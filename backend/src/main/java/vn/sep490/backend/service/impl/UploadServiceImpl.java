package vn.sep490.backend.service.impl;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.service.UploadService;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class UploadServiceImpl implements UploadService {

    private final Cloudinary cloudinary;

    @Override
    public String uploadImage(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.FILE_EMPTY);
        }

        String originalFilename = file.getOriginalFilename();
        String publicValue = generatePublicValue(originalFilename);
        log.info("Uploading file to Cloudinary. publicValue is: {}", publicValue);

        try {
            Map<?, ?> uploadResult = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap("public_id", publicValue));
            String secureUrl = (String) uploadResult.get("secure_url");
            log.info("Upload successful. URL: {}", secureUrl);
            return secureUrl;
        } catch (Exception e) {
            log.error("Error occurred while uploading image to Cloudinary", e);
            throw new AppException(ErrorCode.UPLOAD_FAILED);
        }
    }

    private String generatePublicValue(String originalName) {
        String baseName = getBaseName(originalName);
        // Replace non-alphanumeric characters with underscores to satisfy Cloudinary public ID requirements
        baseName = baseName.replaceAll("[^a-zA-Z0-9_-]", "_");
        return UUID.randomUUID().toString() + "_" + baseName;
    }

    private String getBaseName(String originalName) {
        if (originalName == null || originalName.isBlank()) {
            return "image";
        }
        int dotIndex = originalName.lastIndexOf('.');
        return dotIndex == -1 ? originalName : originalName.substring(0, dotIndex);
    }
}
