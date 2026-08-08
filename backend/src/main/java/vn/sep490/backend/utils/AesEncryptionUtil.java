package vn.sep490.backend.utils;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

@Component
public class AesEncryptionUtil {

    @Value("${secure.storage.key:12345678901234567890123456789012}") // 32 bytes for AES-256
    private String secretKey;

    @Value("${secure.storage.path:/var/secured_data/}")
    private String secureStoragePath;

    public String encryptAndSaveFile(String base64Data, String prefix) {
        if (base64Data == null || base64Data.isBlank()) {
            return null;
        }

        try {
            if (base64Data.contains(",")) {
                base64Data = base64Data.split(",")[1];
            }
            byte[] fileData = Base64.getDecoder().decode(base64Data);

            // Generate 16 byte IV
            byte[] iv = new byte[16];
            new SecureRandom().nextBytes(iv);
            IvParameterSpec ivSpec = new IvParameterSpec(iv);

            SecretKeySpec skeySpec = new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "AES");
            Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
            cipher.init(Cipher.ENCRYPT_MODE, skeySpec, ivSpec);
            byte[] encryptedData = cipher.doFinal(fileData);

            // Ensure directory exists
            File dir = new File(secureStoragePath);
            if (!dir.exists()) {
                dir.mkdirs();
            }

            String filename = prefix + "_" + System.currentTimeMillis() + ".enc";
            File outputFile = new File(dir, filename);

            try (FileOutputStream fos = new FileOutputStream(outputFile)) {
                // Write IV first, then encrypted data
                fos.write(iv);
                fos.write(encryptedData);
            }

            return outputFile.getAbsolutePath();

        } catch (Exception e) {
            throw new RuntimeException("Error encrypting and saving file", e);
        }
    }

    public void deleteFile(String filePath) {
        if (filePath == null || filePath.isBlank()) return;
        try {
            File file = new File(filePath);
            if (file.exists()) {
                file.delete();
            }
        } catch (Exception e) {
            System.err.println("Warning: Failed to delete old file: " + filePath);
        }
    }

    public String decryptAndLoadFile(String filePath) {
        if (filePath == null || filePath.isBlank()) return null;
        try {
            File file = new File(filePath);
            if (!file.exists()) return null;

            byte[] fileData = java.nio.file.Files.readAllBytes(file.toPath());

            byte[] iv = new byte[16];
            byte[] encryptedData = new byte[fileData.length - 16];
            System.arraycopy(fileData, 0, iv, 0, 16);
            System.arraycopy(fileData, 16, encryptedData, 0, encryptedData.length);

            IvParameterSpec ivSpec = new IvParameterSpec(iv);
            SecretKeySpec skeySpec = new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "AES");
            Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
            cipher.init(Cipher.DECRYPT_MODE, skeySpec, ivSpec);

            byte[] decryptedData = cipher.doFinal(encryptedData);

            String base64Data = Base64.getEncoder().encodeToString(decryptedData);
            return "data:image/jpeg;base64," + base64Data;
        } catch (Exception e) {
            throw new RuntimeException("Error decrypting file: " + filePath, e);
        }
    }

    public String encryptText(String text) {
        if (text == null || text.isBlank()) return text;
        try {
            byte[] iv = new byte[16];
            new SecureRandom().nextBytes(iv);
            IvParameterSpec ivSpec = new IvParameterSpec(iv);

            SecretKeySpec skeySpec = new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "AES");
            Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
            cipher.init(Cipher.ENCRYPT_MODE, skeySpec, ivSpec);

            byte[] encrypted = cipher.doFinal(text.getBytes(StandardCharsets.UTF_8));
            
            // Prepend IV for decryption later
            byte[] combined = new byte[iv.length + encrypted.length];
            System.arraycopy(iv, 0, combined, 0, iv.length);
            System.arraycopy(encrypted, 0, combined, iv.length, encrypted.length);
            
            return Base64.getEncoder().encodeToString(combined);
        } catch (Exception e) {
            throw new RuntimeException("Error encrypting text", e);
        }
    }

    public String decryptText(String encryptedBase64) {
        if (encryptedBase64 == null || encryptedBase64.isBlank()) return encryptedBase64;
        try {
            byte[] combined = Base64.getDecoder().decode(encryptedBase64);

            // Extract IV (first 16 bytes)
            byte[] iv = new byte[16];
            byte[] encrypted = new byte[combined.length - 16];
            System.arraycopy(combined, 0, iv, 0, 16);
            System.arraycopy(combined, 16, encrypted, 0, encrypted.length);

            IvParameterSpec ivSpec = new IvParameterSpec(iv);
            SecretKeySpec skeySpec = new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "AES");
            Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
            cipher.init(Cipher.DECRYPT_MODE, skeySpec, ivSpec);

            byte[] decrypted = cipher.doFinal(encrypted);
            return new String(decrypted, StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new RuntimeException("Error decrypting text", e);
        }
    }
}
