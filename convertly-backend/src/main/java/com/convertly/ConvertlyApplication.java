package com.convertly;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class ConvertlyApplication {
    public static void main(String[] args) {
        SpringApplication.run(ConvertlyApplication.class, args);
    }
}
