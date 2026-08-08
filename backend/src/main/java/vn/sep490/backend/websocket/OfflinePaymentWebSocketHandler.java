package vn.sep490.backend.websocket;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.net.URI;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Component
@Slf4j
public class OfflinePaymentWebSocketHandler extends TextWebSocketHandler {

    // Store active sessions mapped by userId
    private final ConcurrentHashMap<String, CopyOnWriteArrayList<WebSocketSession>> sessions = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String userId = getUserIdFromSession(session);
        if (userId != null) {
            sessions.computeIfAbsent(userId, k -> new CopyOnWriteArrayList<>()).add(session);
            log.info("WebSocket connection established for userId: {}", userId);
        } else {
            log.warn("WebSocket connection attempted without userId");
            session.close(CloseStatus.BAD_DATA);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String userId = getUserIdFromSession(session);
        if (userId != null) {
            CopyOnWriteArrayList<WebSocketSession> userSessions = sessions.get(userId);
            if (userSessions != null) {
                userSessions.remove(session);
                if (userSessions.isEmpty()) {
                    sessions.remove(userId);
                }
            }
            log.info("WebSocket connection closed for userId: {}, status: {}", userId, status);
        }
    }

    private String getUserIdFromSession(WebSocketSession session) {
        URI uri = session.getUri();
        if (uri != null && uri.getQuery() != null) {
            String query = uri.getQuery();
            String[] params = query.split("&");
            for (String param : params) {
                String[] pair = param.split("=");
                if (pair.length == 2 && "userId".equals(pair[0])) {
                    return pair[1];
                }
            }
        }
        return null;
    }

    public void notifyPaymentSuccess(int userId, long planId) {
        String userIdStr = String.valueOf(userId);
        CopyOnWriteArrayList<WebSocketSession> userSessions = sessions.get(userIdStr);
        if (userSessions != null) {
            String messagePayload = String.format("{\"event\":\"payment_success\",\"planId\":%d}", planId);
            TextMessage message = new TextMessage(messagePayload);
            for (WebSocketSession session : userSessions) {
                if (session.isOpen()) {
                    try {
                        session.sendMessage(message);
                        log.info("Sent payment success message to userId: {} for planId: {}", userId, planId);
                    } catch (IOException e) {
                        log.error("Error sending WebSocket message to userId: {}", userId, e);
                    }
                }
            }
        }
    }
}
