package vn.sep490.backend.service;

import lombok.extern.slf4j.Slf4j;
import org.opencv.core.*;
import org.opencv.imgcodecs.Imgcodecs;
import org.opencv.imgproc.Imgproc;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import net.sourceforge.tess4j.Tesseract;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.text.Normalizer;
import java.time.Duration;
import java.util.*;
import java.util.List;
import java.util.Base64;

@Service
@Slf4j
public class OpenCvValidationService {

    private final StringRedisTemplate redisTemplate;
    private final Tesseract tesseract;

    private static final int MAX_ATTEMPTS = 4;
    private static final double MIN_LAPLACIAN_VAR = 40.0;
    // Tesseract is NOT thread-safe — serialise all OCR calls
    private final Object tesseractLock = new Object();

    public OpenCvValidationService(StringRedisTemplate redisTemplate) {
        org.bytedeco.javacpp.Loader.load(org.bytedeco.opencv.opencv_java.class);
        this.redisTemplate = redisTemplate;
        this.tesseract = new Tesseract();
        this.tesseract.setDatapath("tessdata");
        this.tesseract.setLanguage("vie+eng");
        this.tesseract.setPageSegMode(3);
        this.tesseract.setOcrEngineMode(1);
    }

    private String removeAccents(String text) {
        if (text == null)
            return "";
        String n = Normalizer.normalize(text, Normalizer.Form.NFD);
        n = n.replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        return n.replace("Đ", "D").replace("đ", "d");
    }

    // ══════════════════════════════════════════════════════════════════════════
    public ImageValidationResult validateImage(String base64Image, String imageType, Integer userId) {
        if (base64Image == null || base64Image.isBlank()) {
            return new ImageValidationResult(false, "Ảnh trống, vui lòng chọn lại.", false);
        }

        String redisKey = "opencv_fail:" + userId + ":" + imageType;

        try {
            if (base64Image.contains(","))
                base64Image = base64Image.split(",")[1];
            byte[] imageBytes = Base64.getDecoder().decode(base64Image);
            Mat matUnchanged = Imgcodecs.imdecode(new MatOfByte(imageBytes), Imgcodecs.IMREAD_UNCHANGED);

            if (matUnchanged.empty()) {
                matUnchanged.release();
                return handleFailure(redisKey, "Định dạng ảnh không hợp lệ. Vui lòng thử lại với file JPG hoặc PNG.");
            }

            try {
                // ── Signature ───────────────────────────────────────────────
                if ("SIGNATURE".equalsIgnoreCase(imageType)) {
                    int drawnPixels = 0;
                    double totalPixels = (double) matUnchanged.rows() * matUnchanged.cols();
                    if (matUnchanged.channels() == 4) {
                        List<Mat> channels = new ArrayList<>();
                        Core.split(matUnchanged, channels);
                        drawnPixels = Core.countNonZero(channels.get(3));
                        channels.forEach(Mat::release);
                    } else {
                        Mat gray = new Mat();
                        Imgproc.cvtColor(matUnchanged, gray,
                                matUnchanged.channels() == 3 ? Imgproc.COLOR_BGR2GRAY : Imgproc.COLOR_BGRA2GRAY);
                        Mat darkMask = new Mat();
                        Imgproc.threshold(gray, darkMask, 200, 255, Imgproc.THRESH_BINARY_INV);
                        drawnPixels = Core.countNonZero(darkMask);
                        gray.release();
                        darkMask.release();
                    }
                    if (drawnPixels / totalPixels <= 0.02) {
                        return handleFailure(redisKey,
                                "Chữ ký quá mờ hoặc quá nhỏ (mật độ ≤ 2%). Vui lòng ký rõ ràng hơn.");
                    }
                    clearFailureCount(redisKey);
                    return new ImageValidationResult(true, "Valid", false);
                }

                // ── Normalise to BGR ────────────────────────────────────────
                Mat mat = new Mat();
                if (matUnchanged.channels() == 4)
                    Imgproc.cvtColor(matUnchanged, mat, Imgproc.COLOR_BGRA2BGR);
                else if (matUnchanged.channels() == 1)
                    Imgproc.cvtColor(matUnchanged, mat, Imgproc.COLOR_GRAY2BGR);
                else
                    matUnchanged.copyTo(mat);

                try {
                    // ── [B] Aspect ratio ────────────────────────────────────
                    double ratio = (double) mat.cols() / mat.rows();
                    if ("VNEID".equalsIgnoreCase(imageType) && ratio > 0.65) {
                        return handleFailure(redisKey,
                                "Ảnh VNeID phải là ảnh chụp dọc màn hình điện thoại (chiều cao phải lớn hơn chiều rộng rõ ràng). Vui lòng chụp lại theo hướng dọc.");
                    }
                    if ("GPLX".equalsIgnoreCase(imageType) && ratio > 0.65) {
                        return handleFailure(redisKey,
                                "Ảnh GPLX phải là ảnh chụp dọc màn hình điện thoại (chiều cao phải lớn hơn chiều rộng rõ ràng). Vui lòng chụp lại theo hướng dọc.");
                    }

                    // ── [C] Blur ────────────────────────────────────────────
                    {
                        Mat gray = new Mat(), laplacian = new Mat();
                        Imgproc.cvtColor(mat, gray, Imgproc.COLOR_BGR2GRAY);
                        Imgproc.Laplacian(gray, laplacian, CvType.CV_64F);
                        MatOfDouble mean = new MatOfDouble(), std = new MatOfDouble();
                        Core.meanStdDev(laplacian, mean, std);
                        double variance = Math.pow(std.get(0, 0)[0], 2);
                        gray.release();
                        laplacian.release();
                        mean.release();
                        std.release();
                        if (variance < MIN_LAPLACIAN_VAR) {
                            return handleFailure(redisKey,
                                    "Ảnh bị mờ hoặc rung tay. Vui lòng chụp lại ở nơi đủ ánh sáng và giữ máy thật ổn định.");
                        }
                    }

                    // ── [D] Glare (skip VNEID, GPLX) ───────────────────────
                    if (!"VNEID".equalsIgnoreCase(imageType) && !"GPLX".equalsIgnoreCase(imageType)) {
                        Mat hsv = new Mat();
                        Imgproc.cvtColor(mat, hsv, Imgproc.COLOR_BGR2HSV);

                        // Bright mask (V > 200)
                        Mat brightMask = new Mat();
                        Core.inRange(hsv, new Scalar(0, 0, 200), new Scalar(180, 255, 255), brightMask);

                        // Restrict to card area if possible
                        Mat cardMask = getCardMask(mat);
                        Mat analysisMask = new Mat();
                        if (cardMask != null) {
                            Core.bitwise_and(brightMask, cardMask, analysisMask);
                            cardMask.release();
                        } else {
                            analysisMask = brightMask.clone();
                        }
                        brightMask.release();

                        int brightPixelCount = Core.countNonZero(analysisMask);
                        double imageArea = (double) mat.rows() * mat.cols();

                        if (brightPixelCount > imageArea * 0.05) {
                            List<Mat> hsvChannels = new ArrayList<>();
                            Core.split(hsv, hsvChannels);
                            Scalar meanS = Core.mean(hsvChannels.get(1), analysisMask);
                            double avgSaturation = meanS.val[0];
                            hsvChannels.forEach(Mat::release);
                            hsv.release();
                            analysisMask.release();

                            double satThreshold = "CCCD_BACK".equalsIgnoreCase(imageType) ? 12.0 : 18.0;
                            log.debug("Glare [{}]: avgSat={:.1f} threshold={:.1f}", imageType, avgSaturation,
                                    satThreshold);
                            if (avgSaturation < satThreshold) {
                                return handleFailure(redisKey,
                                        "Ảnh bị lóa sáng quá mức. Tắt đèn flash và chụp lại ở góc khác.");
                            }
                        } else {
                            hsv.release();
                            analysisMask.release();
                        }
                    }

                    // ── [E] Cut-off (skip VNEID, GPLX) ─────────────────────
                    if (!"VNEID".equalsIgnoreCase(imageType) && !"GPLX".equalsIgnoreCase(imageType)) {
                        if (isDocumentCutOff(mat)) {
                            return handleFailure(redisKey,
                                    "Ảnh chưa chụp đầy đủ giấy tờ. Vui lòng lùi máy ra xa hơn để thấy toàn bộ thẻ.");
                        }
                    }

                    // ── [F] OCR ─────────────────────────────────────────────
                    try {
                        BufferedImage bImage = ImageIO.read(new ByteArrayInputStream(imageBytes));
                        if (bImage != null) {
                            BufferedImage processed = preprocessForOcr(bImage);
                            StringBuilder sb = new StringBuilder();
                            for (int degrees : new int[] { 0, 90, 180, 270 }) {
                                try {
                                    BufferedImage rotated = degrees == 0 ? processed : rotateImage(processed, degrees);
                                    String raw;
                                    synchronized (tesseractLock) {
                                        raw = tesseract.doOCR(rotated);
                                    }
                                    String clean = removeAccents(raw).toUpperCase()
                                            .replaceAll("[^A-Z0-9\\s]", " ")
                                            .replaceAll("\\s+", " ").trim();
                                    sb.append(' ').append(clean);
                                } catch (Exception ex) {
                                    log.debug("OCR at {}° failed: {}", degrees, ex.getMessage());
                                }
                            }
                            String combinedText = sb.toString().trim();
                            log.debug("OCR combined [{}]: {}", imageType,
                                    combinedText.substring(0, Math.min(300, combinedText.length())));

                            if (!matchKeywords(combinedText, imageType)) {
                                log.warn("OCR keyword mismatch [{}]: {}", imageType,
                                        combinedText.substring(0, Math.min(200, combinedText.length())));
                                return handleFailure(redisKey,
                                        "Hệ thống không nhận diện được chữ trên giấy tờ. Đảm bảo bạn tải lên đúng loại thẻ.");
                            }

                            // Critical-field check (CCCD front only)
                            if ("CCCD".equalsIgnoreCase(imageType)) {
                                boolean hasDigits = combinedText.matches("(?s).*\\d{6,}.*");
                                boolean hasDate = combinedText.matches("(?s).*\\d{1,2}\\s+\\d{1,2}\\s+(19|20)\\d{2}.*");
                                boolean hasName = combinedText.matches("(?s).*[A-Z]{3,}(\\s+[A-Z]{3,}){2,}.*");

                                List<String> missing = new ArrayList<>();
                                if (!hasDigits)
                                    missing.add("số CCCD");
                                if (!hasDate)
                                    missing.add("ngày sinh/ngày hết hạn");
                                if (!hasName)
                                    missing.add("họ và tên");

                                if (!missing.isEmpty()) {
                                    String fields = String.join(", ", missing);
                                    log.warn("CCCD critical fields obscured [{}]: {}", fields,
                                            combinedText.substring(0, Math.min(200, combinedText.length())));
                                    return handleFailure(redisKey,
                                            "Thông tin quan trọng không đọc được: " + fields
                                                    + ". Vui lòng đảm bảo số CCCD, họ tên, ngày sinh và ngày hết hạn đều rõ ràng khi chụp.");
                                }
                            }
                        }
                    } catch (Exception e) {
                        log.error("Tesseract OCR error", e);
                        return handleFailure(redisKey, "Lỗi đọc chữ trên ảnh (OCR). Vui lòng chụp rõ nét hơn.");
                    }

                    clearFailureCount(redisKey);
                    return new ImageValidationResult(true, "Valid", false);

                } finally {
                    mat.release();
                }
            } finally {
                matUnchanged.release();
            }
        } catch (Exception e) {
            log.error("Unexpected error in validateImage", e);
            return new ImageValidationResult(false, "Lỗi xử lý ảnh. Vui lòng thử lại.", false);
        }
    }

    // ══════════════════════════════════════════════════════════════════════════
    // Keyword matching
    // ══════════════════════════════════════════════════════════════════════════
    private boolean matchKeywords(String cleanText, String imageType) {
        if ("CCCD".equalsIgnoreCase(imageType)) {
            // Require FULL multi-word phrases — partial matches (e.g. "CAN CUOC" without
            // "CONG DAN")
            // can appear on cut-off images where the right side of the title is missing.
            return cleanText.contains("CAN CUOC CONG DAN");

        } else if ("CCCD_BACK".equalsIgnoreCase(imageType)) {
            // Back-specific tokens only — do NOT include tokens that appear on the front
            return cleanText.contains("IDVNM");

        } else if ("VNEID".equalsIgnoreCase(imageType)) {
            return cleanText.contains("CAN CUOC DIEN TU");

        } else if ("GPLX".equalsIgnoreCase(imageType)) {
            return cleanText.contains("GPLX");
        }
        return true;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // OCR helpers
    // ══════════════════════════════════════════════════════════════════════════
    private BufferedImage preprocessForOcr(BufferedImage src) {
        int maxSide = Math.max(src.getWidth(), src.getHeight());
        if (maxSide < 1500) {
            double scale = 1500.0 / maxSide;
            int nw = (int) (src.getWidth() * scale);
            int nh = (int) (src.getHeight() * scale);
            BufferedImage scaled = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = scaled.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.drawImage(src, 0, 0, nw, nh, null);
            g.dispose();
            src = scaled;
        }
        BufferedImage grey = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D g2 = grey.createGraphics();
        g2.drawImage(src, 0, 0, null);
        g2.dispose();
        java.awt.image.RescaleOp rescale = new java.awt.image.RescaleOp(1.3f, -20f, null);
        return rescale.filter(grey, null);
    }

    private BufferedImage rotateImage(BufferedImage src, int degrees) {
        double rad = Math.toRadians(degrees);
        int w = src.getWidth(), h = src.getHeight();
        int nw = (degrees == 90 || degrees == 270) ? h : w;
        int nh = (degrees == 90 || degrees == 270) ? w : h;
        BufferedImage dest = new BufferedImage(nw, nh, src.getType());
        Graphics2D g = dest.createGraphics();
        g.translate(nw / 2.0, nh / 2.0);
        g.rotate(rad);
        g.drawImage(src, -w / 2, -h / 2, null);
        g.dispose();
        return dest;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // Card mask (for glare restriction)
    // ══════════════════════════════════════════════════════════════════════════
    private Mat getCardMask(Mat mat) {
        Mat gray = new Mat();
        Imgproc.cvtColor(mat, gray, Imgproc.COLOR_BGR2GRAY);
        Imgproc.GaussianBlur(gray, gray, new Size(7, 7), 0);
        Mat edged = new Mat();
        Imgproc.Canny(gray, edged, 40, 120);
        Mat kernel = Imgproc.getStructuringElement(Imgproc.MORPH_RECT, new Size(7, 7));
        Imgproc.dilate(edged, edged, kernel);
        kernel.release();

        List<MatOfPoint> contours = new ArrayList<>();
        Mat hierarchy = new Mat();
        Imgproc.findContours(edged, contours, hierarchy, Imgproc.RETR_EXTERNAL, Imgproc.CHAIN_APPROX_SIMPLE);
        gray.release();
        edged.release();
        hierarchy.release();

        if (contours.isEmpty())
            return null;
        contours.sort((c1, c2) -> Double.compare(Imgproc.contourArea(c2), Imgproc.contourArea(c1)));
        MatOfPoint largest = contours.get(0);
        if (Imgproc.contourArea(largest) < (double) mat.cols() * mat.rows() * 0.20)
            return null;

        Mat mask = Mat.zeros(mat.rows(), mat.cols(), CvType.CV_8UC1);
        Imgproc.fillPoly(mask, List.of(largest), new Scalar(255));
        return mask;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // Cut-off detection (padding approach)
    // ══════════════════════════════════════════════════════════════════════════
    private boolean isDocumentCutOff(Mat mat) {
        int pad = 5;
        Mat padded = new Mat();
        Core.copyMakeBorder(mat, padded, pad, pad, pad, pad, Core.BORDER_CONSTANT, new Scalar(0, 0, 0));

        Mat gray = new Mat();
        Imgproc.cvtColor(padded, gray, Imgproc.COLOR_BGR2GRAY);
        padded.release();
        Imgproc.GaussianBlur(gray, gray, new Size(5, 5), 0);

        Mat edged = new Mat();
        Imgproc.Canny(gray, edged, 30, 90);
        gray.release();

        Mat kernel = Imgproc.getStructuringElement(Imgproc.MORPH_RECT, new Size(7, 7));
        Imgproc.dilate(edged, edged, kernel);
        kernel.release();

        List<MatOfPoint> contours = new ArrayList<>();
        Mat hierarchy = new Mat();
        Imgproc.findContours(edged, contours, hierarchy, Imgproc.RETR_LIST, Imgproc.CHAIN_APPROX_SIMPLE);
        edged.release();
        hierarchy.release();

        if (contours.isEmpty())
            return false;

        int pw = mat.cols() + 2 * pad;
        int ph = mat.rows() + 2 * pad;
        contours.sort((a, b) -> Double.compare(Imgproc.contourArea(b), Imgproc.contourArea(a)));

        // Skip contours that are the artificial padding frame (all 4 sides near padded
        // boundary)
        MatOfPoint cardContour = null;
        for (MatOfPoint c : contours) {
            Rect b = Imgproc.boundingRect(c);
            boolean isFrame = b.x <= 4 && b.y <= 4
                    && (b.x + b.width) >= pw - 4
                    && (b.y + b.height) >= ph - 4;
            if (isFrame)
                continue;
            if (Imgproc.contourArea(c) < (double) pw * ph * 0.10)
                break;
            cardContour = c;
            break;
        }

        if (cardContour == null) {
            log.info("Cut-off check: no card contour found, skipping.");
            return false;
        }

        Rect bounds = Imgproc.boundingRect(cardContour);
        int margin = pad; // 5px

        boolean cutOff = bounds.x <= margin
                || bounds.y <= margin
                || (bounds.x + bounds.width) >= pw - margin
                || (bounds.y + bounds.height) >= ph - margin;

        log.info("Cut-off: bounds=({},{},{},{}) padded={}×{} margin={} → {}",
                bounds.x, bounds.y, bounds.width, bounds.height, pw, ph, margin, cutOff);
        return cutOff;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // Redis / failure handling
    // ══════════════════════════════════════════════════════════════════════════
    private ImageValidationResult handleFailure(String redisKey, String errorMessage) {
        try {
            Long attempts = redisTemplate.opsForValue().increment(redisKey);
            if (attempts != null && attempts == 1) {
                redisTemplate.expire(redisKey, Duration.ofHours(1));
            }
            if (attempts != null && attempts >= MAX_ATTEMPTS) {
                log.warn("Soft-bypass triggered after {} failures for key: {}", attempts, redisKey);
                redisTemplate.delete(redisKey);
                return new ImageValidationResult(true, errorMessage, true);
            }
        } catch (Exception e) {
            log.warn("Redis unavailable, skipping failure tracking for {}: {}", redisKey, e.getMessage());
        }
        return new ImageValidationResult(false, errorMessage, false);
    }

    private void clearFailureCount(String redisKey) {
        try {
            redisTemplate.delete(redisKey);
        } catch (Exception e) {
            log.warn("Redis unavailable, cannot clear failure count for {}: {}", redisKey, e.getMessage());
        }
    }

    // ══════════════════════════════════════════════════════════════════════════
    // OCR Extraction for VNeID
    // ══════════════════════════════════════════════════════════════════════════
    public vn.sep490.backend.dto.response.VneidExtractionResponse extractVneidInfo(String base64Image) {
        if (base64Image == null || base64Image.isBlank()) {
            return new vn.sep490.backend.dto.response.VneidExtractionResponse("", "", "", "");
        }

        try {
            if (base64Image.contains(",")) {
                base64Image = base64Image.split(",")[1];
            }
            byte[] imageBytes = Base64.getDecoder().decode(base64Image);
            
            BufferedImage bImage = ImageIO.read(new ByteArrayInputStream(imageBytes));
            if (bImage == null) {
                return new vn.sep490.backend.dto.response.VneidExtractionResponse("", "", "", "");
            }

            BufferedImage processed = preprocessForOcr(bImage);
            StringBuilder sb = new StringBuilder();

            // Try different rotations to get the text
            for (int degrees : new int[]{0, 90, 180, 270}) {
                try {
                    BufferedImage rotated = degrees == 0 ? processed : rotateImage(processed, degrees);
                    String raw;
                    synchronized (tesseractLock) {
                        raw = tesseract.doOCR(rotated);
                    }
                    sb.append(' ').append(raw);
                } catch (Exception ex) {
                    log.debug("OCR at {}° failed: {}", degrees, ex.getMessage());
                }
            }

            String combinedText = sb.toString();
            String cleanText = combinedText.replaceAll("\\r?\\n", " ").replaceAll("\\s+", " ").trim();
            log.info("VNeID OCR cleanText: {}", cleanText);
            
            String noAccentText = removeAccents(cleanText).toUpperCase();
            String noSpaceText = noAccentText.replaceAll("\\s+", "");
            
            String cccdNumber = "";
            String fullName = "";
            String dob = "";
            String address = "";

            // 1. Extract CCCD (12 digits)
            java.util.regex.Matcher cccdMatcher = java.util.regex.Pattern.compile("\\d{12}").matcher(noSpaceText);
            if (cccdMatcher.find()) {
                cccdNumber = cccdMatcher.group();
            }

            // 2. Extract DOB (dd/MM/yyyy)
            java.util.regex.Matcher dobMatcher = java.util.regex.Pattern.compile("(\\d{2}\\s*/\\s*\\d{2}\\s*/\\s*\\d{4})").matcher(noSpaceText);
            if (dobMatcher.find()) {
                dob = dobMatcher.group(1).replaceAll("\\s+", "");
            }

            // 3. Extract Full Name
            // Look between HO VA TEN or FULL NAME and NGAY SINH or DATE OF BIRTH
            java.util.regex.Matcher nameMatcher = java.util.regex.Pattern.compile("(?:FULL NAME|HO VA TEN)[^A-Z]*([A-Z\\s]+?)(?:DATE OF BIRTH|NGAY SINH)").matcher(noAccentText);
            if (nameMatcher.find()) {
                int start = nameMatcher.start(1);
                int end = nameMatcher.end(1);
                if (noAccentText.length() == cleanText.length() && start >= 0 && end <= cleanText.length()) {
                    fullName = cleanText.substring(start, end).replaceAll("[^\\p{L}\\s]", "").trim();
                } else {
                    fullName = nameMatcher.group(1).replaceAll("[^A-Z\\s]", "").trim();
                }
            } else {
                java.util.regex.Matcher capsNameMatcher = java.util.regex.Pattern.compile("\\b([A-Z][A-Z\\s]{5,})\\b").matcher(noAccentText);
                while (capsNameMatcher.find()) {
                    String candidate = capsNameMatcher.group(1).trim();
                    if (!candidate.contains("CAN CUOC") && !candidate.contains("VIET NAM") && candidate.split(" ").length >= 2) {
                        int start = capsNameMatcher.start(1);
                        int end = capsNameMatcher.end(1);
                        if (noAccentText.length() == cleanText.length() && start >= 0 && end <= cleanText.length()) {
                            fullName = cleanText.substring(start, end).replaceAll("[^\\p{L}\\s]", "").trim();
                        } else {
                            fullName = candidate;
                        }
                        break;
                    }
                }
            }
            
            if (!fullName.isEmpty()) {
                String[] words = fullName.split("\\s+");
                StringBuilder titleCaseName = new StringBuilder();
                for (String word : words) {
                    if (word.length() > 0) {
                        titleCaseName.append(Character.toUpperCase(word.charAt(0)))
                                     .append(word.substring(1).toLowerCase())
                                     .append(" ");
                    }
                }
                fullName = titleCaseName.toString().trim();
            }

            // 4. Extract Address
            java.util.regex.Matcher addressMatcher = java.util.regex.Pattern.compile("(?:THUONG TRU|RESIDENCE)(?:[^A-Z0-9]*PLACE OF RESIDENCE)?[^A-Z0-9]*([\\s\\S]*?)(?:CO GIA TRI|GIA TRI|DAC DIEM|NOT RUOI|DAU VET|DANH TINH|$)").matcher(noAccentText);
            if (addressMatcher.find()) {
                int start = addressMatcher.start(1);
                int end = addressMatcher.end(1);
                String rawAddress = "";
                if (noAccentText.length() == cleanText.length() && start >= 0 && end <= cleanText.length()) {
                    rawAddress = cleanText.substring(start, end).replaceAll("[^\\p{L}0-9\\s,\\.\\/\\-]", "").trim();
                } else {
                    rawAddress = addressMatcher.group(1).replaceAll("[^A-Z0-9\\s,\\.]", "").trim();
                }
                
                // Format Address to Title Case
                String[] words = rawAddress.split("\\s+");
                StringBuilder titleCaseAddr = new StringBuilder();
                for (String word : words) {
                    if (word.length() > 0) {
                        titleCaseAddr.append(Character.toUpperCase(word.charAt(0)))
                                     .append(word.substring(1).toLowerCase())
                                     .append(" ");
                    }
                }
                address = titleCaseAddr.toString().trim();
            }

            log.info("Extracted -> CCCD: {}, DOB: {}, Name: {}, Address: {}", cccdNumber, dob, fullName, address);
            return new vn.sep490.backend.dto.response.VneidExtractionResponse(fullName, dob, cccdNumber, address);

        } catch (Exception e) {
            log.error("Error extracting VNeID info", e);
            return new vn.sep490.backend.dto.response.VneidExtractionResponse("", "", "", "");
        }
    }

    public record ImageValidationResult(boolean isValid, String message, boolean isSoftBypass) {
    }
}
