package vn.sep490.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import vn.sep490.backend.websocket.OfflinePaymentWebSocketHandler;
import vn.sep490.backend.websocket.SlotUpdateWebSocketHandler;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final OfflinePaymentWebSocketHandler offlinePaymentWebSocketHandler;
    private final SlotUpdateWebSocketHandler slotUpdateWebSocketHandler;

    public WebSocketConfig(OfflinePaymentWebSocketHandler offlinePaymentWebSocketHandler,
                           SlotUpdateWebSocketHandler slotUpdateWebSocketHandler) {
        this.offlinePaymentWebSocketHandler = offlinePaymentWebSocketHandler;
        this.slotUpdateWebSocketHandler = slotUpdateWebSocketHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(offlinePaymentWebSocketHandler, "/ws/offline-payment")
                .setAllowedOrigins("*");
        registry.addHandler(slotUpdateWebSocketHandler, "/ws/booking-slots")
                .setAllowedOrigins("*");
    }
}
