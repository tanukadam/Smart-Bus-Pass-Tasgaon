package com.tasgaon.smartbuspass.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
public class QrCodeGeneratorService {

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    private static final int DEFAULT_WIDTH = 350;
    private static final int DEFAULT_HEIGHT = 350;

    public String generateQrCodeImage(String passNumber, String payload) throws IOException {
        Path qrDir = Paths.get(uploadDir, "qrcodes");
        if (!Files.exists(qrDir)) {
            Files.createDirectories(qrDir);
        }

        String fileName = passNumber.replaceAll("[^a-zA-Z0-9.-]", "_") + ".png";
        Path targetPath = qrDir.resolve(fileName);

        try {
            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            Map<EncodeHintType, Object> hints = new HashMap<>();
            hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
            hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.H);
            hints.put(EncodeHintType.MARGIN, 2);

            BitMatrix bitMatrix = qrCodeWriter.encode(payload, BarcodeFormat.QR_CODE, DEFAULT_WIDTH, DEFAULT_HEIGHT, hints);
            MatrixToImageWriter.writeToPath(bitMatrix, "PNG", targetPath);

            log.info("Generated QR Code saved to: {}", targetPath.toAbsolutePath());
            return "/uploads/qrcodes/" + fileName;
        } catch (Exception e) {
            log.error("Failed to generate QR code for pass: {}", passNumber, e);
            throw new IOException("QR Code Generation failed", e);
        }
    }
}
