*** Settings ***
Documentation     Session 4 verification suite for TourCheck (rule R-01, AC-01, AC-02).
...               Equivalence classes and boundary values for steepest slope (X) and highest point (Y).
...               Bulletin Allgaeu 2026-12-12: level 3 above 2,000 m, level 2 below.
...               Valid: slope 0-90 deg, highest point 1-4,810 m (Alps). Invalid input must be rejected.
Library           TourCheckLibrary.py
Test Template     Tour Should Get Result

*** Test Cases ***                                   BULLETIN                    SLOPE    HIGHEST    EXPECTED
TC-01 AC-01 normal: 15 deg, lower band               allgaeu_2026-12-12.json     15       1500       Go
TC-02 AC-01 boundary: 29 deg, upper band             allgaeu_2026-12-12.json     29       2400       Go
TC-03 AC-01 boundary: exactly 30 deg                 allgaeu_2026-12-12.json     30       2400       No-go
TC-04 AC-01 adverse: 35 deg, upper band              allgaeu_2026-12-12.json     35       2400       No-go
TC-05 AC-01 boundary: exactly at limit 2,000 m       allgaeu_2026-12-12.json     35       2000       Go
TC-06 AC-01 boundary: just above limit 2,001 m       allgaeu_2026-12-12.json     35       2001       No-go
TC-07 AC-02 risk: no bulletin, never Go              NONE                        25       2100       Cannot be verified
TC-08 Input risk: negative slope -1 deg              allgaeu_2026-12-12.json     -1       2400       Invalid input
TC-09 Input risk: slope above 90 deg                 allgaeu_2026-12-12.json     91       1500       Invalid input
TC-10 Input risk: highest point 0 m                  allgaeu_2026-12-12.json     20       0          Invalid input
TC-11 Input risk: highest point above 4,810 m        allgaeu_2026-12-12.json     20       5000       Invalid input

*** Keywords ***
Tour Should Get Result
    [Arguments]    ${bulletin}    ${slope}    ${highest}    ${expected}
    Check Tour With Bulletin    ${bulletin}    ${slope}    ${highest}
    Result Should Be    ${expected}
