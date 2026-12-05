package com.example.theatre.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "SeatCategories")
public class SeatCategory {

    @Id
    @Column(name = "CategoryCode", nullable = false, length = 20)
    private String categoryCode;

    @Column(name = "DisplayName", nullable = false, length = 50)
    private String displayName;

    @Column(name = "Price", nullable = false, precision = 10, scale = 2)
    private BigDecimal price;
}
