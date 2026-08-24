package com.careerplatform.reference;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class DocumentTextExtractorTest {
    @TempDir Path tempDir;

    @Test
    void extractsAndNormalizesTxtContent() throws Exception {
        Path file = tempDir.resolve("reference.txt");
        Files.writeString(file, " Skills:\r\n\r\n\r\n Python\t\tRAG   Docker \n\n Responsibilities ");
        DocumentTextExtractor extractor = new DocumentTextExtractor();

        String text = extractor.extract(file, "reference.txt", "text/plain");

        assertThat(text).contains("Skills:");
        assertThat(text).contains("Python RAG Docker");
        assertThat(text).doesNotContain("\r");
    }

    @Test
    void normalizesWhitespaceWithoutRemovingHeadings() {
        DocumentTextExtractor extractor = new DocumentTextExtractor();

        String text = extractor.normalize("SUMMARY\n\n\n\nBuilt   AI\t workflows");

        assertThat(text).isEqualTo("SUMMARY\n\nBuilt AI workflows");
    }
}
