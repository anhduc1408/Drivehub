package vn.sep490.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.repository.UserRepository;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/debug")
@RequiredArgsConstructor
public class DebugController {
    private final UserRepository userRepository;

    @GetMapping("/users")
    public List<String> getAllUsers() {
        return userRepository.findAll().stream()
                .map(u -> "Email: " + u.getEmail() + ", Password: " + u.getPassword() + ", Length: " + (u.getPassword() != null ? u.getPassword().length() : 0))
                .collect(Collectors.toList());
    }
}
