package vn.sep490.backend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import vn.sep490.backend.dto.response.ApiResponse;
import vn.sep490.backend.service.UploadService;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1/uploads")
@RequiredArgsConstructor
@Tag(name = "Uploads")
public class UploadController {

    private final UploadService uploadService;

    @Operation(summary = "Đẩy ảnh lên Cloudinary")
    @PostMapping(value = "/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<String> uploadImage(@RequestParam("file") MultipartFile file) throws IOException {
        String imageUrl = uploadService.uploadImage(file);
        return ApiResponse.<String>builder()
                .result(imageUrl)
                .build();
    }
}
