@api @products
Feature: Products API
  The catalog API is the contract behind the web shop and mobile clients.

  @smoke
  Scenario: Listing products returns a paginated catalog
    When I send a GET request to "/products?page=1"
    Then the response status should be 200
    And the response should match the "paginated products" schema
    And the response field "current_page" should equal 1

  @regression
  Scenario Outline: Searching "<term>" returns only matching products
    When I send a GET request to "/products/search?q=<term>"
    Then the response status should be 200
    And the response should match the "paginated products" schema
    And every product in the response should mention "<term>"

    Examples:
      | term   |
      | pliers |
      | saw    |

  @regression
  Scenario: Requesting an unknown product returns 404
    When I send a GET request to "/products/does-not-exist"
    Then the response status should be 404
    And the response field "message" should contain "not found"
