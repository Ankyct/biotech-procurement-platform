package com.biotech.procurement;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:context-test")
class BackendApplicationTests {

	@Test
	void contextLoads() {
	}

}
