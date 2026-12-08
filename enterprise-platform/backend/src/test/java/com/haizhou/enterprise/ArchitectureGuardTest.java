package com.haizhou.enterprise;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(
    packages = "com.haizhou.enterprise",
    importOptions = ImportOption.DoNotIncludeTests.class)
public class ArchitectureGuardTest {

  @ArchTest
  static final ArchRule domainShouldStayPureJava =
      noClasses()
          .that()
          .resideInAPackage("..domain..")
          .should()
          .dependOnClassesThat()
          .resideInAnyPackage(
              "org.springframework..",
              "com.baomidou..",
              "jakarta.servlet..",
              "..infrastructure..",
              "..interfaces..",
              "..application..");

  @ArchTest
  static final ArchRule interfacesShouldNotDependOnPersistence =
      noClasses()
          .that()
          .resideInAPackage("..interfaces.rest..")
          .should()
          .dependOnClassesThat()
          .resideInAnyPackage("..infrastructure.persistence..");
}
