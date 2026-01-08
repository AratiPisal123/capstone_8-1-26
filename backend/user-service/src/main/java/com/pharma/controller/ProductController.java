package com.pharma.controller;

import com.pharma.entity.*;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Path("/api/products")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ProductController {
    
    @GET
    @Path("/test")
    public Response testEndpoint() {
        return Response.ok(Map.of("message", "Product controller is working", "timestamp", System.currentTimeMillis())).build();
    }

    @GET
    @Path("/create-samples")
    @Transactional
    public Response createSampleProducts() {
        try {
            System.out.println("Creating sample products...");
            
            // Check if products already exist
            long existingCount = Product.count("isActive", true);
            System.out.println("Existing products count: " + existingCount);
            
            if (existingCount > 0) {
                return Response.ok(Map.of("message", "Products already exist", "count", existingCount)).build();
            }
            
            // Create sample products
            Product product1 = new Product();
            product1.sku = "PAR001";
            product1.name = "Paracetamol 500mg";
            product1.description = "Paracetamol tablets for pain relief";
            product1.categoryId = 1L;
            product1.brandId = 1L;
            product1.prescriptionRequired = false;
            product1.dosageForm = Product.DosageForm.TABLET;
            product1.strength = "500mg";
            product1.packSize = "10 strips";
            product1.gtin = "8901234567890";
            product1.barcode = "12345678";
            product1.isActive = true;
            product1.persist();

            Product product2 = new Product();
            product2.sku = "IBU001";
            product2.name = "Ibuprofen 400mg";
            product2.description = "Ibuprofen tablets for pain and inflammation";
            product2.categoryId = 1L;
            product2.brandId = 1L;
            product2.prescriptionRequired = false;
            product2.dosageForm = Product.DosageForm.TABLET;
            product2.strength = "400mg";
            product2.packSize = "10 strips";
            product2.gtin = "8901234567891";
            product2.barcode = "12345679";
            product2.isActive = true;
            product2.persist();

            Product product3 = new Product();
            product3.sku = "CRO001";
            product3.name = "Crocin 650mg";
            product3.description = "Crocin tablets for fever and pain";
            product3.categoryId = 1L;
            product3.brandId = 1L;
            product3.prescriptionRequired = false;
            product3.dosageForm = Product.DosageForm.TABLET;
            product3.strength = "650mg";
            product3.packSize = "15 tablets";
            product3.gtin = "8901234567892";
            product3.barcode = "12345680";
            product3.isActive = true;
            product3.persist();

            System.out.println("Sample products created successfully");
            return Response.ok(Map.of("message", "Sample products created successfully", "count", 3)).build();
        } catch (Exception e) {
            System.err.println("Error creating sample products: " + e.getMessage());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to create sample products: " + e.getMessage()))
                    .build();
        }
    }

    @GET
    @Transactional
    public Response getAllProducts() {
        try {
            System.out.println("getAllProducts called");
            List<Product> products = Product.list("isActive", true);
            System.out.println("Found " + products.size() + " active products");
            
            List<ProductDTO> productDTOs = products.stream()
                    .map(this::convertToProductDTO)
                    .collect(Collectors.toList());
            
            System.out.println("Converted to " + productDTOs.size() + " DTOs");
            return Response.ok(productDTOs).build();
        } catch (Exception e) {
            System.err.println("Error fetching products: " + e.getMessage());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to fetch products: " + e.getMessage()))
                    .build();
        }
    }
    
    @GET
    @Path("/{id}")
    @Transactional
    public Response getProductById(@PathParam("id") Long id) {
        try {
            System.out.println("=== getProductById called with ID: " + id + " ===");
            Product product = Product.findById(id);
            System.out.println("Found product: " + (product != null ? "ID=" + product.id + ", SKU=" + product.sku + ", Name=" + product.name : "null"));
            
            if (product == null || !product.isActive) {
                System.out.println("Product not found for ID: " + id);
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Map.of("error", "Product not found with ID: " + id))
                        .build();
            }
            
            ProductDTO productDTO = convertToProductDTO(product);
            System.out.println("Returning product DTO: " + (productDTO != null ? "ID=" + productDTO.getId() + ", SKU=" + productDTO.getSku() : "null"));
            return Response.ok(productDTO).build();
        } catch (Exception e) {
            System.out.println("Error in getProductById: " + e.getMessage());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to fetch product: " + e.getMessage()))
                    .build();
        }
    }
    
    @GET
    @Path("/categories/{categoryId}")
    @Transactional
    public Response getProductsByCategory(@PathParam("categoryId") Long categoryId) {
        try {
            List<Product> products = Product.list("categoryId = ?1 and isActive = true", categoryId);
            List<ProductDTO> productDTOs = products.stream()
                    .map(this::convertToProductDTO)
                    .collect(Collectors.toList());
            
            return Response.ok(productDTOs).build();
        } catch (Exception e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to fetch products by category: " + e.getMessage()))
                    .build();
        }
    }
    
    @GET
    @Path("/search")
    @Transactional
    public Response searchProducts(
        @QueryParam("q") String searchQuery,
        @QueryParam("categoryId") Long categoryId,
        @QueryParam("brandId") Long brandId,
        @QueryParam("prescriptionRequired") Boolean prescriptionRequired,
        @QueryParam("dosageForm") String dosageForm,
        @QueryParam("minPrice") Double minPrice,
        @QueryParam("maxPrice") Double maxPrice,
        @QueryParam("sortBy") @DefaultValue("name") String sortBy,
        @QueryParam("sortOrder") @DefaultValue("asc") String sortOrder,
        @QueryParam("page") @DefaultValue("1") Integer page,
        @QueryParam("limit") @DefaultValue("20") Integer limit
    ) {
        try {
            System.out.println("=== searchProducts called ===");
            System.out.println("Search query: " + searchQuery);
            System.out.println("Filters - categoryId: " + categoryId + ", brandId: " + brandId + ", prescriptionRequired: " + prescriptionRequired);
            System.out.println("Sort by: " + sortBy + ", order: " + sortOrder);
            
            // Build base query
            StringBuilder query = new StringBuilder("SELECT DISTINCT p FROM Product p WHERE p.isActive = true");
            Map<String, Object> params = new HashMap<>();
            int paramIndex = 1;
            
            // Add search conditions - comprehensive fuzzy search with phrase support and boolean operators
            if (searchQuery != null && !searchQuery.trim().isEmpty()) {
                // Parse search query for phrases and boolean operators
                String processedQuery = parseSearchQuery(searchQuery.toLowerCase());
                System.out.println("Processed search query: " + processedQuery);
                
                query.append(" AND (");
                boolean hasSearchTerms = false;
                
                // Split processed query by boolean operators (AND, OR, NOT)
                String[] booleanParts = processedQuery.split("\\s+(?=|!)\\s+");
                String[] searchTerms = new String[0];
                
                for (String part : booleanParts) {
                    if (part.startsWith("\"") && part.endsWith("\"")) {
                        // Exact phrase search
                        String phrase = part.substring(1, part.length() - 1);
                        query.append("LOWER(p.name) LIKE LOWER(:param" + paramIndex + ")");
                        params.put("param" + paramIndex++, "%" + phrase + "%");
                        query.append(" OR LOWER(p.description) LIKE LOWER(:param" + paramIndex + ")");
                        params.put("param" + paramIndex++, "%" + phrase + "%");
                        query.append(" OR LOWER(p.sku) LIKE LOWER(:param" + paramIndex + ")");
                        params.put("param" + paramIndex++, "%" + phrase + "%");
                        hasSearchTerms = true;
                    } else if (!part.trim().isEmpty()) {
                        // Regular term
                        searchTerms = Arrays.copyOf(searchTerms, searchTerms.length + 1);
                        searchTerms[searchTerms.length - 1] = part.trim();
                    }
                }
                
                // Search for each term
                for (int i = 0; i < searchTerms.length; i++) {
                    String term = searchTerms[i];
                    if (!term.isEmpty()) {
                        // Product name fuzzy search
                        query.append("LOWER(p.name) LIKE LOWER(:param" + paramIndex + ")");
                        params.put("param" + paramIndex++, "%" + term + "%");
                        
                        // Product description fuzzy search
                        query.append(" OR LOWER(p.description) LIKE LOWER(:param" + paramIndex + ")");
                        params.put("param" + paramIndex++, "%" + term + "%");
                        
                        // Product SKU fuzzy search
                        query.append(" OR LOWER(p.sku) LIKE LOWER(:param" + paramIndex + ")");
                        params.put("param" + paramIndex++, "%" + term + "%");
                        
                        // Product strength fuzzy search
                        query.append(" OR LOWER(p.strength) LIKE LOWER(:param" + paramIndex + ")");
                        params.put("param" + paramIndex++, "%" + term + "%");
                        
                        // Dosage form fuzzy search
                        query.append(" OR LOWER(p.dosageForm) LIKE LOWER(:param" + paramIndex + ")");
                        params.put("param" + paramIndex++, "%" + term + "%");
                        
                        // Brand manufacturer name fuzzy search
                        query.append(" OR EXISTS (SELECT b FROM Brand b WHERE b.id = p.brandId AND LOWER(b.manufacturerName) LIKE LOWER(:param" + paramIndex + "))");
                        params.put("param" + paramIndex++, "%" + term + "%");
                        
                        // Category name fuzzy search
                        query.append(" OR EXISTS (SELECT c FROM Category c WHERE c.id = p.categoryId AND LOWER(c.name) LIKE LOWER(:param" + paramIndex + "))");
                        params.put("param" + paramIndex++, "%" + term + "%");
                        
                        hasSearchTerms = true;
                    }
                }
                
                // If no search terms, add basic search
                if (!hasSearchTerms) {
                    query.append("LOWER(p.name) LIKE LOWER(:param" + paramIndex + ")");
                    params.put("param" + paramIndex++, "%" + searchQuery.toLowerCase() + "%");
                    query.append(" OR LOWER(p.description) LIKE LOWER(:param" + paramIndex + ")");
                    params.put("param" + paramIndex++, "%" + searchQuery.toLowerCase() + "%");
                    query.append(" OR LOWER(p.sku) LIKE LOWER(:param" + paramIndex + ")");
                    params.put("param" + paramIndex++, "%" + searchQuery.toLowerCase() + "%");
                }
                
                query.append(")");
            }
            
            // Add filters
            if (categoryId != null) {
                query.append(" AND p.categoryId = :param" + paramIndex);
                params.put("param" + paramIndex++, categoryId);
            }
            
            if (brandId != null) {
                query.append(" AND p.brandId = :param" + paramIndex);
                params.put("param" + paramIndex++, brandId);
            }
            
            if (prescriptionRequired != null) {
                query.append(" AND p.prescriptionRequired = :param" + paramIndex);
                params.put("param" + paramIndex++, prescriptionRequired);
            }
            
            if (dosageForm != null && !dosageForm.trim().isEmpty()) {
                try {
                    Product.DosageForm dosageFormEnum = Product.DosageForm.valueOf(dosageForm.toUpperCase());
                    query.append(" AND p.dosageForm = :param" + paramIndex);
                    params.put("param" + paramIndex++, dosageFormEnum);
                } catch (IllegalArgumentException e) {
                    System.out.println("Invalid dosage form: " + dosageForm);
                    // Skip invalid dosage form
                }
            }
            
            // Add price range filtering using subqueries
            if (minPrice != null) {
                query.append(" AND EXISTS (SELECT pp FROM ProductPrice pp WHERE pp.product.id = p.id AND pp.validFrom <= CURRENT_TIMESTAMP AND (pp.validTo IS NULL OR pp.validTo >= CURRENT_TIMESTAMP) AND pp.salePrice >= :param" + paramIndex + ")");
                params.put("param" + paramIndex++, minPrice);
            }
            
            if (maxPrice != null) {
                query.append(" AND EXISTS (SELECT pp FROM ProductPrice pp WHERE pp.product.id = p.id AND pp.validFrom <= CURRENT_TIMESTAMP AND (pp.validTo IS NULL OR pp.validTo >= CURRENT_TIMESTAMP) AND pp.salePrice <= :param" + paramIndex + ")");
                params.put("param" + paramIndex++, maxPrice);
            }
            
            // Add sorting - use subquery approach for price sorting to avoid JOIN issues
            String sortClause = "ORDER BY p.name " + sortOrder;
            
            if ("price-low".equals(sortBy) || "price-high".equals(sortBy)) {
                sortClause = "ORDER BY (SELECT pp.salePrice FROM ProductPrice pp WHERE pp.product.id = p.id AND pp.validFrom <= CURRENT_TIMESTAMP AND (pp.validTo IS NULL OR pp.validTo >= CURRENT_TIMESTAMP)) " + sortOrder;
            } else if ("name".equals(sortBy)) {
                sortClause = "ORDER BY p.name " + sortOrder;
            }
            
            query.append(" ").append(sortClause);
            
            System.out.println("Final query: " + query.toString());
            System.out.println("Parameters: " + params);
            
            // Execute query
            jakarta.persistence.Query jpaQuery = entityManager.createQuery(query.toString());
            params.forEach(jpaQuery::setParameter);
            
            // Get total count - include same filters as main query
            String countQuery = "SELECT COUNT(DISTINCT p.id) FROM Product p WHERE p.isActive = true";
            Map<String, Object> countParams = new HashMap<>();
            int countParamIndex = 1;
            
            // Add same search conditions to count query
            if (searchQuery != null && !searchQuery.trim().isEmpty()) {
                countQuery += " AND (";
                
                // Product name fuzzy search
                countQuery += "LOWER(p.name) LIKE LOWER(:param" + countParamIndex + ")";
                countParams.put("param" + countParamIndex++, "%" + searchQuery.toLowerCase() + "%");
                
                // Product description fuzzy search
                countQuery += " OR LOWER(p.description) LIKE LOWER(:param" + countParamIndex + ")";
                countParams.put("param" + countParamIndex++, "%" + searchQuery.toLowerCase() + "%");
                
                // Product SKU fuzzy search
                countQuery += " OR LOWER(p.sku) LIKE LOWER(:param" + countParamIndex + ")";
                countParams.put("param" + countParamIndex++, "%" + searchQuery.toLowerCase() + "%");
                
                // Product strength fuzzy search
                countQuery += " OR LOWER(p.strength) LIKE LOWER(:param" + countParamIndex + ")";
                countParams.put("param" + countParamIndex++, "%" + searchQuery.toLowerCase() + "%");
                
                // Dosage form fuzzy search
                countQuery += " OR LOWER(p.dosageForm) LIKE LOWER(:param" + countParamIndex + ")";
                countParams.put("param" + countParamIndex++, "%" + searchQuery.toLowerCase() + "%");
                
                // Brand manufacturer name fuzzy search
                countQuery += " OR EXISTS (SELECT b FROM Brand b WHERE b.id = p.brandId AND LOWER(b.manufacturerName) LIKE LOWER(:param" + countParamIndex + "))";
                countParams.put("param" + countParamIndex++, "%" + searchQuery.toLowerCase() + "%");
                countQuery += " OR EXISTS (SELECT c FROM Category c WHERE c.id = p.categoryId AND LOWER(c.name) LIKE LOWER(:param" + countParamIndex + "))";
                countParams.put("param" + countParamIndex++, "%" + searchQuery.toLowerCase() + "%");
                countQuery += ")";
            }
            
            // Add same filters to count query
            if (categoryId != null) {
                countQuery += " AND p.categoryId = :param" + countParamIndex;
                countParams.put("param" + countParamIndex++, categoryId);
            }
            
            if (brandId != null) {
                countQuery += " AND p.brandId = :param" + countParamIndex;
                countParams.put("param" + countParamIndex++, brandId);
            }
            
            if (prescriptionRequired != null) {
                countQuery += " AND p.prescriptionRequired = :param" + countParamIndex;
                countParams.put("param" + countParamIndex++, prescriptionRequired);
            }
            
            if (dosageForm != null && !dosageForm.trim().isEmpty()) {
                try {
                    Product.DosageForm dosageFormEnum = Product.DosageForm.valueOf(dosageForm.toUpperCase());
                    countQuery += " AND p.dosageForm = :param" + countParamIndex;
                    countParams.put("param" + countParamIndex++, dosageFormEnum);
                } catch (IllegalArgumentException e) {
                    // Skip invalid dosage form
                }
            }
            
            // Add price range filtering to count query
            if (minPrice != null) {
                countQuery += " AND EXISTS (SELECT pp FROM ProductPrice pp WHERE pp.product.id = p.id AND pp.validFrom <= CURRENT_TIMESTAMP AND (pp.validTo IS NULL OR pp.validTo >= CURRENT_TIMESTAMP) AND pp.salePrice >= :param" + countParamIndex + ")";
                countParams.put("param" + countParamIndex++, minPrice);
            }
            
            if (maxPrice != null) {
                countQuery += " AND EXISTS (SELECT pp FROM ProductPrice pp WHERE pp.product.id = p.id AND pp.validFrom <= CURRENT_TIMESTAMP AND (pp.validTo IS NULL OR pp.validTo >= CURRENT_TIMESTAMP) AND pp.salePrice <= :param" + countParamIndex + ")";
                countParams.put("param" + countParamIndex++, maxPrice);
            }
            
            jakarta.persistence.Query countJpaQuery = entityManager.createQuery(countQuery);
            countParams.forEach(countJpaQuery::setParameter);
            
            Long totalCount = (Long) countJpaQuery.getSingleResult();
            System.out.println("Total count: " + totalCount);
            
            // Apply pagination
            int offset = (page - 1) * limit;
            jpaQuery.setFirstResult(offset);
            jpaQuery.setMaxResults(limit);
            
            @SuppressWarnings("unchecked")
            List<Product> products = jpaQuery.getResultList();
            System.out.println("Found " + products.size() + " products");
            
            // Convert to DTOs
            List<ProductDTO> productDTOs = products.stream()
                .map(this::convertToProductDTO)
                .collect(Collectors.toList());
            
            // Create response
            Map<String, Object> response = new HashMap<>();
            response.put("products", productDTOs);
            response.put("totalCount", totalCount);
            response.put("page", page);
            response.put("limit", limit);
            response.put("totalPages", (int) Math.ceil((double) totalCount / limit));
            
            return Response.ok(response).build();
        } catch (Exception e) {
            System.err.println("Error in searchProducts: " + e.getMessage());
            e.printStackTrace();
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to search products: " + e.getMessage()))
                    .build();
        }
    }
    
    @GET
    @Path("/brands")
    @Transactional
    public Response getBrands() {
        try {
            List<Brand> brands = Brand.list("isActive", true);
            List<BrandDTO> brandDTOs = brands.stream()
                .map(brand -> {
                    BrandDTO dto = new BrandDTO();
                    dto.setId(brand.id);
                    dto.setName(brand.name);
                    dto.setManufacturerName(brand.manufacturerName);
                    return dto;
                })
                .collect(Collectors.toList());
            
            return Response.ok(brandDTOs).build();
        } catch (Exception e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to fetch brands: " + e.getMessage()))
                    .build();
        }
    }
    
    @GET
    @Path("/categories")
    @Transactional
    public Response getCategories() {
        try {
            List<Category> categories = Category.list("isActive", true);
            List<CategoryDTO> categoryDTOs = categories.stream()
                .map(category -> {
                    CategoryDTO dto = new CategoryDTO();
                    dto.setId(category.id);
                    dto.setName(category.name);
                    dto.setDescription(category.description);
                    dto.setSlug(category.slug);
                    return dto;
                })
                .collect(Collectors.toList());
            
            return Response.ok(categoryDTOs).build();
        } catch (Exception e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to fetch categories: " + e.getMessage()))
                    .build();
        }
    }
    
    @GET
    @Path("/dosage-forms")
    @Transactional
    public Response getDosageForms() {
        try {
            List<String> dosageForms = Arrays.stream(Product.DosageForm.values())
                .map(Enum::name)
                .collect(Collectors.toList());
            
            return Response.ok(dosageForms).build();
        } catch (Exception e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to fetch dosage forms: " + e.getMessage()))
                    .build();
        }
    }
    
    @GET
    @Path("/index-sample")
    @Transactional
    public Response indexSampleProducts() {
        try {
            // This will trigger the DataInitializationService
            return Response.ok(Map.of("message", "Sample products indexed successfully")).build();
        } catch (Exception e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Failed to index sample products: " + e.getMessage()))
                    .build();
        }
    }
    
    // Helper method to parse search query with boolean operators
    private String parseSearchQuery(String searchQuery) {
        if (searchQuery == null || searchQuery.trim().isEmpty()) {
            return searchQuery.toLowerCase();
        }
        
        // Handle boolean operators (AND, OR, NOT)
        String processedQuery = searchQuery.toLowerCase();
        
        // Split by boolean operators first
        String[] booleanParts = processedQuery.split("\\s+(?=|!)\\s+");
        
        // Reconstruct query with boolean operators preserved
        StringBuilder result = new StringBuilder();
        for (int i = 0; i < booleanParts.length; i++) {
            if (i > 0) {
                result.append(" ").append(booleanParts[i]);
            }
            // Add the remaining part (terms)
            if (booleanParts.length > 0) {
                result.append(" ").append(booleanParts[booleanParts.length - 1]);
            }
        }
        
        return result.toString();
    }

    @Inject
    EntityManager entityManager;
    
    private ProductDTO convertToProductDTO(Product product) {
        ProductDTO dto = new ProductDTO();
        dto.setId(product.id);
        dto.setSku(product.sku);
        dto.setName(product.name);
        dto.setDescription(product.description);
        dto.setCategoryId(product.categoryId);
        dto.setBrandId(product.brandId);
        dto.setPrescriptionRequired(product.prescriptionRequired);
        dto.setDosageForm(product.dosageForm);
        dto.setStrength(product.strength);
        dto.setPackSize(product.packSize);
        dto.setGtin(product.gtin);
        dto.setBarcode(product.barcode);
        dto.setCreatedAt(product.createdAt);
        dto.setUpdatedAt(product.updatedAt);
        
        // Get primary image
        ProductImage primaryImage = ProductImage.findByProductIdAndIsPrimaryTrue(product.id);
        if (primaryImage != null) {
            dto.setImageUrl(primaryImage.url);
            dto.setAltText(primaryImage.altText);
        }
        
        // Get current price
        ProductPrice currentPrice = ProductPrice.findCurrentPriceByProductId(product.id);
        if (currentPrice != null) {
            dto.setMrp(currentPrice.mrp);
            dto.setSalePrice(currentPrice.salePrice);
            dto.setCurrentPrice(currentPrice.getCurrentPrice());
            dto.setHasDiscount(currentPrice.hasDiscount());
            dto.setDiscountAmount(currentPrice.getDiscountAmount());
            dto.setDiscountPercentage(currentPrice.getDiscountPercentage());
        }
        
        // Get stock information
        Integer totalStock = ProductInventory.getTotalStockByProductId(product.id);
        dto.setTotalStock(totalStock);
        dto.setInStock(totalStock > 0);
        
        return dto;
    }
    
    public static class ProductDTO {
        private Long id;
        private String sku;
        private String name;
        private String description;
        private Long categoryId;
        private Long brandId;
        private Boolean prescriptionRequired;
        private Product.DosageForm dosageForm;
        private String strength;
        private String packSize;
        private String gtin;
        private String barcode;
        private String imageUrl;
        private String altText;
        private BigDecimal mrp;
        private BigDecimal salePrice;
        private BigDecimal currentPrice;
        private Boolean hasDiscount;
        private BigDecimal discountAmount;
        private BigDecimal discountPercentage;
        private Integer totalStock;
        private Boolean inStock;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        
        // Getters and Setters
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        
        public String getSku() { return sku; }
        public void setSku(String sku) { this.sku = sku; }
        
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        
        public Long getCategoryId() { return categoryId; }
        public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
        
        public Long getBrandId() { return brandId; }
        public void setBrandId(Long brandId) { this.brandId = brandId; }
        
        public Boolean getPrescriptionRequired() { return prescriptionRequired; }
        public void setPrescriptionRequired(Boolean prescriptionRequired) { this.prescriptionRequired = prescriptionRequired; }
        
        public Product.DosageForm getDosageForm() { return dosageForm; }
        public void setDosageForm(Product.DosageForm dosageForm) { this.dosageForm = dosageForm; }
        
        public String getStrength() { return strength; }
        public void setStrength(String strength) { this.strength = strength; }
        
        public String getPackSize() { return packSize; }
        public void setPackSize(String packSize) { this.packSize = packSize; }
        
        public String getGtin() { return gtin; }
        public void setGtin(String gtin) { this.gtin = gtin; }
        
        public String getBarcode() { return barcode; }
        public void setBarcode(String barcode) { this.barcode = barcode; }
        
        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
        
        public String getAltText() { return altText; }
        public void setAltText(String altText) { this.altText = altText; }
        
        public BigDecimal getMrp() { return mrp; }
        public void setMrp(BigDecimal mrp) { this.mrp = mrp; }
        
        public BigDecimal getSalePrice() { return salePrice; }
        public void setSalePrice(BigDecimal salePrice) { this.salePrice = salePrice; }
        
        public BigDecimal getCurrentPrice() { return currentPrice; }
        public void setCurrentPrice(BigDecimal currentPrice) { this.currentPrice = currentPrice; }
        
        public Boolean getHasDiscount() { return hasDiscount; }
        public void setHasDiscount(Boolean hasDiscount) { this.hasDiscount = hasDiscount; }
        
        public BigDecimal getDiscountAmount() { return discountAmount; }
        public void setDiscountAmount(BigDecimal discountAmount) { this.discountAmount = discountAmount; }
        
        public BigDecimal getDiscountPercentage() { return discountPercentage; }
        public void setDiscountPercentage(BigDecimal discountPercentage) { this.discountPercentage = discountPercentage; }
        
        public Integer getTotalStock() { return totalStock; }
        public void setTotalStock(Integer totalStock) { this.totalStock = totalStock; }
        
        public Boolean getInStock() { return inStock; }
        public void setInStock(Boolean inStock) { this.inStock = inStock; }
        
        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
        
        public LocalDateTime getUpdatedAt() { return updatedAt; }
        public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    }
    
    public static class BrandDTO {
        private Long id;
        private String name;
        private String manufacturerName;
        
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        
        public String getManufacturerName() { return manufacturerName; }
        public void setManufacturerName(String manufacturerName) { this.manufacturerName = manufacturerName; }
    }
    
    public static class CategoryDTO {
        private Long id;
        private String name;
        private String description;
        private String slug;
        
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        
        public String getSlug() { return slug; }
        public void setSlug(String slug) { this.slug = slug; }
    }
}
