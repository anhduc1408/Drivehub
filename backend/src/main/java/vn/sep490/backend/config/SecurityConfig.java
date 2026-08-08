package vn.sep490.backend.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import java.util.List;

@Configuration
@EnableWebSecurity // Kích hoạt tính năng Web Security cho ứng dụng
@EnableMethodSecurity // Cho phép phân quyền dựa trên Annotation (như @PreAuthorize) ở tầng
                      // Service/Controller
public class SecurityConfig {

    @Autowired
    @Lazy
    private CustomJwtDecoder customJwtDecoder;

    // Danh sách các API "mở", ai cũng có thể truy cập mà không cần Token (Login,
    // Register, Refresh...)
    private final String[] PUBLIC_ENDPOINTS = {
            "/api/v1/users/register", "/api/v1/auth/token", "/api/v1/auth/**",
            "/api/v1/auth/introspect", "/api/v1/otp/send", "/api/v1/payments/webhook",
            "/api/public/leads",
            "/api/v1/orders/send-otp", "/api/v1/orders/submit"
    };

    private final String[] PUBLIC_GET_ENDPOINTS = {
            "/api/v1/policies", "/api/v1/policies/**",
            "/api/v1/rules", "/api/v1/rules/**",
            "/api/v1/debug/**",
            // UC-06: Public course catalog & detail - no token required (BR-1 / Ex-3 via rate-limiter)
            "/api/public/courses", "/api/public/courses/**",
            "/ws/**"
    };

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity httpSecurity) throws Exception {
        // Cấu hình CORS
        httpSecurity.cors(cors -> cors.configurationSource(corsConfigurationSource()));
        // 1. Cấu hình phân quyền cho các Request
        httpSecurity.authorizeHttpRequests(request -> request
                .requestMatchers(HttpMethod.POST, PUBLIC_ENDPOINTS).permitAll() // Cho phép POST vào các endpoint công
                                                                                // khai
                .requestMatchers(HttpMethod.GET, PUBLIC_GET_ENDPOINTS).permitAll() // Cho phép GET vào các endpoint công
                                                                                   // khai
                .requestMatchers("/v3/api-docs", "/v3/api-docs/**", "/swagger-resources", "/swagger-resources/**",
                        "/configuration/ui", "/configuration/security", "/swagger-ui/**", "/swagger-ui.html",
                        "/webjars/swagger-ui/**", "/swagger-ui/index.html")
                .permitAll() // Cho phép Swagger UI
                .anyRequest().authenticated()); // Tất cả các request khác đều phải xác thực (có Token)

        // 2. Cấu hình ứng dụng đóng vai trò là OAuth2 Resource Server
        httpSecurity.oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwtConfigurer -> jwtConfigurer
                        .decoder(customJwtDecoder) // Sử dụng bộ giải mã tùy chỉnh để check Blacklist
                        .jwtAuthenticationConverter(jwtAuthenticationConverter())) // Chuyển đổi Claim từ JWT sang
                                                                                   // Authority trong Spring
                .authenticationEntryPoint(new JwtAuthenticationEntryPoint())); // Xử lý lỗi khi xác thực thất bại

        // 3. Tắt CSRF (vì chúng ta dùng JWT/Stateless, không dùng Session/Cookie nên
        // không sợ tấn công CSRF)
        httpSecurity.csrf(csrf -> csrf.disable());

        return httpSecurity.build();
    }

    /**
     * Tùy chỉnh cách chuyển đổi từ JWT sang đối tượng Authentication của Spring
     * Security.
     * Mặc định Spring sẽ thêm tiền tố "SCOPE_", hàm này giúp bạn tùy chỉnh hoặc
     * loại bỏ nó.
     */
    @Bean
    JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter jwtAuthenticationConverter = new JwtAuthenticationConverter();
        jwtAuthenticationConverter.setJwtGrantedAuthoritiesConverter(jwt -> {
            java.util.Collection<org.springframework.security.core.GrantedAuthority> authorities = new java.util.ArrayList<>();

            // Lấy claim có thể chứa role (thường là "scope", "roles", hoặc "authorities")
            Object claim = jwt.getClaim("scope");
            if (claim == null)
                claim = jwt.getClaim("roles");
            if (claim == null)
                claim = jwt.getClaim("authorities");

            if (claim instanceof String) {
                // Tách role dựa trên khoảng trắng hoặc dấu phẩy để hỗ trợ nhiều role trên 1
                // String
                String[] roles = ((String) claim).split("[,\\s]+");
                for (String role : roles) {
                    if (!role.trim().isEmpty()) {
                        authorities.add(
                                new org.springframework.security.core.authority.SimpleGrantedAuthority(role.trim()));
                    }
                }
            } else if (claim instanceof java.util.Collection) {
                // Nếu roles được lưu dưới dạng List hoặc Array
                for (Object role : (java.util.Collection<?>) claim) {
                    authorities.add(
                            new org.springframework.security.core.authority.SimpleGrantedAuthority(role.toString()));
                }
            }
            return authorities;
        });

        return jwtAuthenticationConverter;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("http://localhost:5173"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of(
                "Authorization", "Content-Type", "Cache-Control",
                "Idempotency-Key", "X-Idempotency-Key", "X-Requested-With"
        ));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}