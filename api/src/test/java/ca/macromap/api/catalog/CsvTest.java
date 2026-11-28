package ca.macromap.api.catalog;

import org.junit.jupiter.api.Test;

import java.io.StringReader;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class CsvTest {

    @Test
    void readsQuotedFieldsWithCommasQuotesAndNewlines() throws Exception {
        String text = "slug,name,description\naw,A&W,\"Burgers, poutine\"\nkfc,\"KFC \"\"Original\"\"\",\"two\nlines\"\n";
        List<Map<String, String>> rows = Csv.read(new StringReader(text));
        assertThat(rows).hasSize(2);
        assertThat(rows.get(0).get("description")).isEqualTo("Burgers, poutine");
        assertThat(rows.get(1).get("name")).isEqualTo("KFC \"Original\"");
        assertThat(rows.get(1).get("description")).isEqualTo("two\nlines");
    }

    @Test
    void emptyFieldsAreNullAndShortRowsArePadded() throws Exception {
        List<Map<String, String>> rows = Csv.read(new StringReader("a,b,c\r\n1,,\r\n2\r\n"));
        assertThat(rows.get(0).get("b")).isNull();
        assertThat(rows.get(1).get("c")).isNull();
        assertThat(rows.get(1).get("a")).isEqualTo("2");
    }

    @Test
    void addressJoinsWhatOpenStreetMapHas() {
        assertThat(CatalogLoader.address(Map.of("street", "85 Front St E", "city", "Toronto"))).isEqualTo("85 Front St E, Toronto, ON");
        assertThat(CatalogLoader.address(Map.of())).isNull();
    }
}
