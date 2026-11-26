package com.tasgaon.smartbuspass.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Slf4j
@Service
public class FileStorageService {

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    public String storeDocument(MultipartFile file, String subfolder) throws IOException {
        Path targetFolder = Paths.get(uploadDir, subfolder);
        if (!Files.exists(targetFolder)) {
            Files.createDirectories(targetFolder);
        }

        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "doc.png");
        String extension = "";
        int dotIdx = originalFilename.lastIndexOf('.');
        if (dotIdx >= 0) {
            extension = originalFilename.substring(dotIdx);
        }

        String storedFileName = UUID.randomUUID().toString() + extension;
        Path targetLocation = targetFolder.resolve(storedFileName);

        Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
        log.info("Stored file at: {}", targetLocation.toAbsolutePath());

        return "/uploads/" + subfolder + "/" + storedFileName;
    }
}
