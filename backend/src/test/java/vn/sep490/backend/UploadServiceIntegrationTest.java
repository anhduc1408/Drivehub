package vn.sep490.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import vn.sep490.backend.service.UploadService;

import java.io.File;
import java.nio.file.Files;

@SpringBootTest
class UploadServiceIntegrationTest {

    @Autowired
    private UploadService uploadService;

    @Test
    void testUpload() {
        System.out.println("--- STARTING UPLOAD INTEGRATION TEST ---");
        try {
            File imageFile = new File("C:/Users/Admin/.gemini/antigravity-ide/brain/ce5c73fc-0580-47a5-9e00-a39093c10227/test_avatar_1781711480348.png");
            if (!imageFile.exists()) {
                System.out.println("ERROR: Image file does not exist at path: " + imageFile.getAbsolutePath());
                return;
            }
            byte[] fileContent = Files.readAllBytes(imageFile.toPath());
            MockMultipartFile file = new MockMultipartFile(
                "file", 
                "test_avatar.png", 
                "image/png", 
                fileContent
            );
            String url = uploadService.uploadImage(file);
            System.out.println("Upload success! URL is: " + url);
        } catch (Exception e) {
            System.out.println("EXCEPTION ENCOUNTERED IN TEST:");
            e.printStackTrace();
        }
        System.out.println("--- ENDING UPLOAD INTEGRATION TEST ---");
    }
}
