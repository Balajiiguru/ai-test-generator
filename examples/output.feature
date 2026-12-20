Feature: Reset My Password
  # Source story: As a customer I want to reset my password so that I can regain access to my account

  Scenario: Password reset flow (happy path)
    Given the user is on the forgot-password page
    When the user requests a password reset link by email
    Then a reset link is sent and the new password allows sign-in

  Scenario: Negative path
    Given the user is on the forgot-password page
    When the user submits invalid input
    Then a clear validation error is shown and no state changes
