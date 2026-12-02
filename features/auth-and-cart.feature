@api @auth @cart
Feature: Authentication and cart API

  @smoke
  Scenario: A signed-in customer can read their profile
    Given I am authenticated as "customer"
    When I send a GET request to "/users/me"
    Then the response status should be 200
    And the response should match the "user" schema
    And the response field "email" should equal "customer@practicesoftwaretesting.com"

  @regression
  Scenario: The profile endpoint requires authentication
    When I send a GET request to "/users/me"
    Then the response status should be 401

  @regression
  Scenario Outline: Login is rejected for "<email>" / "<password>"
    When I log in with email "<email>" and password "<password>"
    Then the response status should be 401
    And the response field "error" should equal "Unauthorized"

    Examples:
      | email                                | password  |
      | customer@practicesoftwaretesting.com | nope      |
      | nobody@example.com                   | welcome01 |

  @smoke
  Scenario: Adding a product to a cart
    Given I have a new empty cart
    When I add 2 of an in-stock product to the cart
    And I send a GET request to the cart
    Then the response status should be 200
    And the response should match the "cart" schema
    And the cart should contain 1 line with quantity 2
