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
  Scenario: Login is rejected for an unknown email
    When I log in with email "nobody@example.com" and password "welcome01"
    Then the response status should be 401
    And the response field "error" should equal "Unauthorized"

  # Spare account only: Toolshop locks an account after 3 failed logins (423), so wrong passwords
  # must never target the accounts other scenarios sign in with.
  @regression
  Scenario: Login is rejected for a wrong password
    When I log in as "lockoutTarget" with a wrong password
    Then the login should be refused as unauthorized or locked

  @smoke
  Scenario: Adding a product to a cart
    Given I have a new empty cart
    When I add 2 of an in-stock product to the cart
    And I send a GET request to the cart
    Then the response status should be 200
    And the response should match the "cart" schema
    And the cart should contain 1 line with quantity 2
