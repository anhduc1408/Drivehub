// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\interceptor\IdempotencyInterceptor.java
package vn.sep490.backend.interceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.concurrent.TimeUnit;

@Component
@Slf4j
public class IdempotencyInterceptor implements HandlerInterceptor {

    private final StringRedisTemplate redisTemplate;
    private static final String HEADER_IDEMPOTENCY_KEY = "X-Idempotency-Key";
    private static final long TTL_SECONDS = 5;

    public IdempotencyInterceptor(@Autowired(required = false) StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        if ("POST".equalsIgnoreCase(request.getMethod())) {
            String idempotencyKey = request.getHeader(HEADER_IDEMPOTENCY_KEY);
            if (idempotencyKey != null && !idempotencyKey.trim().isEmpty()) {
                if (redisTemplate == null) {
                    log.warn("Redis is not available/configured. Skipping idempotency check for key: {}", idempotencyKey);
                    return true;
                }
                String redisKey = "idempotency:" + idempotencyKey;
                try {
                    Boolean isSet = redisTemplate.opsForValue().setIfAbsent(redisKey, "processing", TTL_SECONDS, TimeUnit.SECONDS);
                    
                    if (Boolean.FALSE.equals(isSet)) {
                        log.warn("Duplicate request detected for idempotency key: {}", idempotencyKey);
                        throw new IllegalStateException("Duplicate request detected. Please wait.");
                    }
                } catch (org.springframework.data.redis.RedisConnectionFailureException e) {
                    log.error("Redis is down! Skipping idempotency check for key: {}", idempotencyKey);
                } catch (Exception e) {
                    log.error("Error during idempotency check: {}", e.getMessage());
                }
            }
        }
        return true;
    }
}
