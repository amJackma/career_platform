package com.careerplatform.reference;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Service;

@Service
public class DocumentTextExtractor {
    public String extract(Path path, String originalFileName, String mimeType) {
        String extension = extension(originalFileName);
        try {
            String text = switch (extension) {
                case "pdf" -> extractPdf(path);
                case "docx" -> extractDocx(path);
                case "txt" -> Files.readString(path, StandardCharsets.UTF_8);
                default -> throw new IllegalArgumentException("Unsupported document type.");
            };
            String normalized = normalize(text);
            if (normalized.length() < 20) {
                throw new IllegalArgumentException("Reference text could not be extracted.");
            }
            return normalized;
        } catch (IOException exception) {
            throw new IllegalArgumentException("Reference text could not be extracted.");
        }
    }

    public String normalize(String text) {
        if (text == null) {
            return "";
        }
        return text.replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", " ")
                .replace("\r\n", "\n")
                .replace('\r', '\n')
                .replaceAll("[ \t]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }

    private String extractPdf(Path path) throws IOException {
        try (PDDocument document = Loader.loadPDF(path.toFile())) {
            return new PDFTextStripper().getText(document);
        }
    }

    private String extractDocx(Path path) throws IOException {
        try (XWPFDocument document = new XWPFDocument(Files.newInputStream(path));
             XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
            return extractor.getText();
        }
    }

    private String extension(String fileName) {
        int index = fileName == null ? -1 : fileName.lastIndexOf('.');
        return index < 0 ? "" : fileName.substring(index + 1).toLowerCase(Locale.ROOT);
    }
}
