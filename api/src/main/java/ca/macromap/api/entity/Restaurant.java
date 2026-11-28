package ca.macromap.api.entity;

import java.time.LocalDate;


import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;


@Entity
@Table(name="restaurants")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Restaurant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name="slug" , nullable = false, unique = true)
    private String slug;

    @Column(name="name",nullable = false)
    private String name;

    @Column(name="category",nullable = false)
    private String category;

    @Column(name = "website")
    private String website;

    @Column(name = "logo_url")
    private String logoUrl;

    @Column(name = "description")
    private String description;

    @Column(name = "brand_color")
    private String brandColor;

    /** The nutrition guide the menu comes from, e.g. "KFC Canada nutrition chart (PDF, Oct 2026)". */
    @Column(name = "source")
    private String source;

    @Column(name = "source_date")
    private LocalDate sourceDate;

    /** The guide is a copy from a third-party site, not the chain's own. */
    @Column(name = "third_party", nullable = false)
    private boolean thirdParty;




}
