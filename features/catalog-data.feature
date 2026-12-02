@api @catalog
Feature: Catalog reference data
  Written using only existing steps, no new code needed (see `npm run bdd:steps`).

  @regression
  Scenario: Brands are available
    When I send a GET request to "/brands"
    Then the response status should be 200
    And the response field "0.name" should equal "ForgeFlex Tools"

  @regression
  Scenario: The catalog starts with Combination Pliers
    When I send a GET request to "/products?page=1"
    Then the response status should be 200
    And the response field "data.0.name" should equal "Combination Pliers"
