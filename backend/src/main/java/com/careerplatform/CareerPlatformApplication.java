package com.careerplatform;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

import com.careerplatform.reference.StorageProperties;
import com.careerplatform.ai.AIProperties;

@SpringBootApplication
@EnableJpaAuditing
@EnableConfigurationProperties({StorageProperties.class, AIProperties.class})
public class CareerPlatformApplication {
    public static void main(String[] args) {
        SpringApplication.run(CareerPlatformApplication.class, args);
    }
}
