package vn.sep490.backend.service;

import java.util.Map;

public interface PayOSService {
    Map<String, Object> createPaymentLink(long orderCode, int amount, String description) throws Exception;
    boolean verifyWebhookSignature(Map<String, Object> webhookPayload) throws Exception;
    Map<String, Object> getPaymentLinkInformation(long orderCode) throws Exception;
    Map<String, Object> cancelPaymentLink(long orderCode, String cancellationReason) throws Exception;
}

