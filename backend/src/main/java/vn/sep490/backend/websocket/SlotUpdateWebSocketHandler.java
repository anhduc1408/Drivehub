// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\websocket\SlotUpdateWebSocketHandler.java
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
public class SlotUpdateWebSocketHandler extends TextWebSocketHandler {

    // Store active sessions mapped by instructorId
    private final ConcurrentHashMap<String, CopyOnWriteArrayList<WebSocketSession>> sessions = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String instructorId = getInstructorIdFromSession(session);
        if (instructorId != null) {
            sessions.computeIfAbsent(instructorId, k -> new CopyOnWriteArrayList<>()).add(session);
            log.info("WebSocket connection established for instructorId: {}", instructorId);
        } else {
            log.warn("WebSocket connection attempted without instructorId");
            session.close(CloseStatus.BAD_DATA);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String instructorId = getInstructorIdFromSession(session);
        if (instructorId != null) {
            CopyOnWriteArrayList<WebSocketSession> instructorSessions = sessions.get(instructorId);
            if (instructorSessions != null) {
                instructorSessions.remove(session);
                if (instructorSessions.isEmpty()) {
                    sessions.remove(instructorId);
                }
            }
            log.info("WebSocket connection closed for instructorId: {}, status: {}", instructorId, status);
        }
    }

    private String getInstructorIdFromSession(WebSocketSession session) {
        URI uri = session.getUri();
        if (uri != null && uri.getQuery() != null) {
            String query = uri.getQuery();
            String[] params = query.split("&");
            for (String param : params) {
                String[] pair = param.split("=");
                if (pair.length == 2 && "instructorId".equals(pair[0])) {
                    return pair[1];
                }
            }
        }
        return null;
    }

    public void notifySlotChanged(int instructorId) {
        String instIdStr = String.valueOf(instructorId);
        CopyOnWriteArrayList<WebSocketSession> instructorSessions = sessions.get(instIdStr);
        if (instructorSessions != null) {
            String messagePayload = String.format("{\"event\":\"slot_changed\",\"instructorId\":%d}", instructorId);
            TextMessage message = new TextMessage(messagePayload);
            for (WebSocketSession session : instructorSessions) {
                if (session.isOpen()) {
                    try {
                        session.sendMessage(message);
                        log.info("Sent slot changed notification to session for instructorId: {}", instructorId);
                    } catch (IOException e) {
                        log.error("Error sending WebSocket message to session for instructorId: {}", instructorId, e);
                    }
                }
            }
        }
    }
}
