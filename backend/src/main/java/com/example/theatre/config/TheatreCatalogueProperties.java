package com.example.theatre.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@ConfigurationProperties(prefix = "theatre.catalogue")
public class TheatreCatalogueProperties {

    /**
     * Base movie catalogue. Bound from {@code theatre.catalogue.movies} when overridden;
     * defaults to the seeded and documented project movies.
     */
    private List<String> movies = new ArrayList<>(List.of(
            "Amelie",
            "Dune: Part Two",
            "Inception",
            "Interstellar",
            "La La Land",
            "Oppenheimer",
            "Parasite",
            "Spirited Away",
            "The Dark Knight",
            "The Grand Budapest Hotel",
            "Whiplash"
    ));
}
