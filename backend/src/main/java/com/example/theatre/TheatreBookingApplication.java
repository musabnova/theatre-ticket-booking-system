package com.example.theatre;

import com.example.theatre.config.TheatreCatalogueProperties;
import com.example.theatre.config.TheatreProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties({TheatreProperties.class, TheatreCatalogueProperties.class})
public class TheatreBookingApplication {

    public static void main(String[] args) {
        SpringApplication.run(TheatreBookingApplication.class, args);
    }
}
