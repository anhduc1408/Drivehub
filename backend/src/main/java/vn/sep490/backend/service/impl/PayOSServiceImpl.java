package vn.sep490.backend.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import vn.sep490.backend.config.PayOSConfig;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.service.PayOSService;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class PayOSServiceImpl implements PayOSService {

    private final PayOSConfig payOSConfig;
    private final ObjectMapper objectMapper;

    @Override
    public Map<String, Object> createPaymentLink(long orderCode, int amount, String description) throws Exception {
        String cleanedDesc = cleanDescription(description);
        String cancelUrl = payOSConfig.getCancelUrl();
        String returnUrl = payOSConfig.getReturnUrl();

        String signature = calculateCreateSignature(amount, cancelUrl, cleanedDesc, orderCode, returnUrl);

        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.set("x-client-id", payOSConfig.getClientId());
        headers.set("x-api-key", payOSConfig.getApiKey());
        headers.set("Content-Type", "application/json");

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("orderCode", orderCode);
        body.put("amount", amount);
        body.put("description", cleanedDesc);
        body.put("cancelUrl", cancelUrl);
        body.put("returnUrl", returnUrl);
        body.put("signature", signature);

        Map<String, Object> itemMap = new LinkedHashMap<>();
        itemMap.put("name", "Thanh toan hoc phi");
        itemMap.put("price", amount);
        itemMap.put("quantity", 1);
        body.put("items", Collections.singletonList(itemMap));

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        log.info("Sending request to PayOS to create payment link. OrderCode: {}, Amount: {}", orderCode, amount);
        try {
            ResponseEntity<Map> responseEntity = restTemplate.exchange(
                    "https://api-merchant.payos.vn/v2/payment-requests",
                    HttpMethod.POST,
                    request,
                    Map.class
            );
            Map<String, Object> responseBody = responseEntity.getBody();

            if (responseBody == null || !"00".equals(responseBody.get("code"))) {
                String desc = responseBody != null ? String.valueOf(responseBody.get("desc")) : "Unknown error";
                log.error("PayOS API returned error: {}", desc);
                throw new AppException(ErrorCode.PAYOS_CONNECTION_ERROR);
            }

            @SuppressWarnings("unchecked")
            Map<String, Object> responseData = (Map<String, Object>) responseBody.get("data");
            return responseData;
        } catch (Exception e) {
            log.error("Error connecting to PayOS API: {}", e.getMessage(), e);
            throw new AppException(ErrorCode.PAYOS_CONNECTION_ERROR);
        }
    }

    @Override
    public Map<String, Object> getPaymentLinkInformation(long orderCode) throws Exception {
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.set("x-client-id", payOSConfig.getClientId());
        headers.set("x-api-key", payOSConfig.getApiKey());
        headers.set("Content-Type", "application/json");

        HttpEntity<Void> entity = new HttpEntity<>(headers);
        log.info("Querying PayOS status for OrderCode: {}", orderCode);
        try {
            ResponseEntity<Map> responseEntity = restTemplate.exchange(
                    "https://api-merchant.payos.vn/v2/payment-requests/" + orderCode,
                    HttpMethod.GET,
                    entity,
                    Map.class
            );
            Map<String, Object> responseBody = responseEntity.getBody();

            if (responseBody == null || !"00".equals(responseBody.get("code"))) {
                String desc = responseBody != null ? String.valueOf(responseBody.get("desc")) : "Unknown error";
                log.error("PayOS API returned error when fetching status: {}", desc);
                throw new AppException(ErrorCode.PAYOS_CONNECTION_ERROR);
            }

            @SuppressWarnings("unchecked")
            Map<String, Object> responseData = (Map<String, Object>) responseBody.get("data");
            return responseData;
        } catch (Exception e) {
            log.error("Error connecting to PayOS API to get status: {}", e.getMessage(), e);
            throw new AppException(ErrorCode.PAYOS_CONNECTION_ERROR);
        }
    }

    @Override
    public Map<String, Object> cancelPaymentLink(long orderCode, String cancellationReason) throws Exception {
        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.set("x-client-id", payOSConfig.getClientId());
        headers.set("x-api-key", payOSConfig.getApiKey());
        headers.set("Content-Type", "application/json");

        Map<String, Object> body = new HashMap<>();
        body.put("cancellationReason", cancellationReason);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
        log.info("Cancelling PayOS payment link for OrderCode: {}", orderCode);
        try {
            ResponseEntity<Map> responseEntity = restTemplate.exchange(
                    "https://api-merchant.payos.vn/v2/payment-requests/" + orderCode + "/cancel",
                    HttpMethod.POST,
                    entity,
                    Map.class
            );
            Map<String, Object> responseBody = responseEntity.getBody();

            if (responseBody == null || !"00".equals(responseBody.get("code"))) {
                String desc = responseBody != null ? String.valueOf(responseBody.get("desc")) : "Unknown error";
                log.error("PayOS API returned error when cancelling payment link: {}", desc);
                throw new AppException(ErrorCode.PAYOS_CONNECTION_ERROR);
            }

            @SuppressWarnings("unchecked")
            Map<String, Object> responseData = (Map<String, Object>) responseBody.get("data");
            return responseData;
        } catch (Exception e) {
            log.error("Error connecting to PayOS API to cancel payment: {}", e.getMessage(), e);
            throw new AppException(ErrorCode.PAYOS_CONNECTION_ERROR);
        }
    }


    @Override
    public boolean verifyWebhookSignature(Map<String, Object> webhookPayload) throws Exception {
        if (webhookPayload == null) {
            return false;
        }
        Object dataObj = webhookPayload.get("data");
        Object signatureObj = webhookPayload.get("signature");
        if (dataObj == null || signatureObj == null) {
            return false;
        }

        @SuppressWarnings("unchecked")
        Map<String, Object> data = objectMapper.convertValue(dataObj, new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {});
        String signature = String.valueOf(signatureObj);
        String computed = generateSignatureFromData(data);
        return signature.equalsIgnoreCase(computed);
    }

    private String calculateCreateSignature(int amount, String cancelUrl, String description, long orderCode, String returnUrl) throws Exception {
        String data = "amount=" + amount
                + "&cancelUrl=" + cancelUrl
                + "&description=" + description
                + "&orderCode=" + orderCode
                + "&returnUrl=" + returnUrl;

        return hmacSha256(payOSConfig.getChecksumKey(), data);
    }

    private String hmacSha256(String key, String data) throws Exception {
        javax.crypto.Mac mac = javax.crypto.Mac.getInstance("HmacSHA256");
        mac.init(new javax.crypto.spec.SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] result = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder(result.length * 2);
        for (byte b : result) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private String urlEncode(String value) {
        return URLEncoder.encode(Optional.ofNullable(value).orElse(""), StandardCharsets.UTF_8);
    }

    private Object normalizeNested(Object valueObj) {
        if (valueObj instanceof Map<?, ?> map) {
            Map<String, Object> sorted = new TreeMap<>();
            for (Map.Entry<?, ?> entry : map.entrySet()) {
                sorted.put(String.valueOf(entry.getKey()), normalizeNested(entry.getValue()));
            }
            return sorted;
        }
        if (valueObj instanceof Collection<?> col) {
            List<Object> list = new ArrayList<>();
            for (Object item : col) {
                list.add(normalizeNested(item));
            }
            return list;
        }
        return valueObj;
    }

    private String generateSignatureFromData(Map<String, Object> data) throws Exception {
        if (data == null || data.isEmpty()) {
            return "";
        }
        List<String> keys = new ArrayList<>(data.keySet());
        Collections.sort(keys);

        List<String> pairs = new ArrayList<>();
        for (String key : keys) {
            Object valueObj = data.get(key);
            String value;
            if (valueObj == null || "null".equalsIgnoreCase(String.valueOf(valueObj)) || "undefined".equalsIgnoreCase(String.valueOf(valueObj))) {
                value = "";
            } else if (valueObj instanceof Map || valueObj instanceof Collection) {
                Object normalized = normalizeNested(valueObj);
                value = objectMapper.writeValueAsString(normalized);
            } else {
                value = String.valueOf(valueObj);
            }
            pairs.add(key + "=" + urlEncode(value));
        }

        String dataStr = String.join("&", pairs);
        return hmacSha256(payOSConfig.getChecksumKey(), dataStr);
    }

    private String cleanDescription(String description) {
        if (description == null || description.isBlank()) {
            return "Thanh toan hoc phi";
        }
        // Remove accents and special characters, keep only alphanumeric and spaces/dashes
        String temp = java.text.Normalizer.normalize(description, java.text.Normalizer.Form.NFD);
        Pattern pattern = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
        temp = pattern.matcher(temp).replaceAll("");
        temp = temp.replace('đ', 'd').replace('Đ', 'D');
        temp = temp.replaceAll("[^a-zA-Z0-9 -]", "");
        if (temp.length() > 25) {
            temp = temp.substring(0, 25);
        }
        return temp.trim();
    }
}
