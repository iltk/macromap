package ca.macromap.api.entity;


import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Setter
@Getter
@AllArgsConstructor
@NoArgsConstructor
@Table(name="menu_items")
public class MenuItem {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;


    @ManyToOne(fetch = FetchType.LAZY) // Always use LAZY fetch for performance
    @JoinColumn(name = "restaurant_id")
    private Restaurant restaurant;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "menu_category")
    private String menuCategory;

    /** Order on the chain's own menu. */
    @Column(name = "position", nullable = false)
    private int position;

    @Column(name = "serving_g", precision = 6, scale = 1)
    private BigDecimal servingG;

    /** "Small", "Large", "12\"" when the same dish comes in sizes. */
    @Column(name = "size_label")
    private String sizeLabel;

    @Column(name = "calories")
    private Integer calories;

    @Column(name = "protein", precision = 5, scale = 2)
    private BigDecimal protein;

    @Column(name = "carbs", precision = 5, scale = 2)
    private BigDecimal carbs;

    @Column(name = "fat", precision = 5, scale = 2)
    private BigDecimal fat;




    @Column(name = "image_url")
    private String imageUrl;

    @Column(name = "description")
    private String description;

    /** The source's numbers don't add up (macros vs stated calories), so they aren't trusted. */
    @Column(name = "needs_check", nullable = false)
    private boolean needsCheck;

    /** A whole pizza, platter or family pack: more than one person's serving. */
    @Column(name = "shareable", nullable = false)
    private boolean shareable;





}

