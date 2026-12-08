package com.ecommerce.docs;

import com.ecommerce.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ApiDocsTest extends IntegrationTest {

    @Test
    void apiDocsArePublicAndDescribeEveryEndpoint() throws Exception {
        String json = mvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat((String) JsonPath.read(json, "$.info.title")).isEqualTo("Ecommerce Shop API");
        assertThat((String) JsonPath.read(json, "$.components.securitySchemes.bearerAuth.scheme")).isEqualTo("bearer");

        Map<String, Object> paths = JsonPath.read(json, "$.paths");
        assertThat(paths).containsKeys("/api/auth/login", "/api/items/{slug}", "/api/orders",
                "/api/admin/orders/{code}/items", "/api/admin/customers/{customerId}/lock",
                "/api/admin/stats/overview", "/api/admin/uploads/cleanup");

        List<String> withoutSummary = JsonPath.read(json, "$.paths.*.*[?(!@.summary)].operationId");
        assertThat(withoutSummary).isEmpty();
        List<String> untagged = JsonPath.read(json, "$.paths.*.*[?(!@.tags)].operationId");
        assertThat(untagged).isEmpty();

        List<String> operationIds = JsonPath.read(json, "$.paths.*.*.operationId");
        assertThat(operationIds).doesNotHaveDuplicates().noneMatch(id -> id.matches(".*_[0-9]+"))
                .contains("authLogin", "adminOrderUpdateItems", "itemGetBySlug");

        assertThat((List<?>) JsonPath.read(json, "$.paths['/api/auth/login'].post.security")).isEmpty();
        assertThat((List<?>) JsonPath.read(json, "$.paths['/api/items'].get.security")).isEmpty();
        assertThat((List<?>) JsonPath.read(json, "$.paths['/api/categories'].get.security")).isEmpty();
        Map<String, Object> ordersGet = JsonPath.read(json, "$.paths['/api/orders'].get");
        assertThat(ordersGet).doesNotContainKey("security");
        Map<String, Object> categoryPut = JsonPath.read(json, "$.paths['/api/categories/{id}'].put");
        assertThat(categoryPut).doesNotContainKey("security");
        assertThat(json).doesNotContain("\"name\":\"jwt\"");
    }

    @Test
    void swaggerUiIsServedWithoutLogin() throws Exception {
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
    }
}
