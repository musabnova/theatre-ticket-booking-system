package com.example.theatre.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;

@Getter
@Setter
@ConfigurationProperties(prefix = "theatre.ticket")
public class TheatreProperties {

    /**
     * Price charged for one seat. Bound from {@code theatre.ticket.unit-price}.
     */
    private BigDecimal unitPrice;
}
