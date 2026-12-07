*** Settings ***
Documentation     Acceptance tests for TourCheck rule R-01 (AC-01, AC-02).
...               Each row: bulletin file, steepest slope, highest point, expected result.
Library           TourCheckLibrary.py
Test Template     Tour Should Get Result

*** Test Cases ***                          BULLETIN                       SLOPE    HIGHEST    EXPECTED
AC-01 level 3 above limit, 35 deg           allgaeu_2026-12-12.json        35       2400       No-go
AC-01 level 3 above limit, 29 deg           allgaeu_2026-12-12.json        29       2400       Go
Boundary level 3, exactly 30 deg            allgaeu_2026-12-12.json        30       2400       No-go
Below limit uses lower level                allgaeu_2026-12-12.json        35       1900       Go
Exactly at limit uses lower level           allgaeu_2026-12-12.json        35       2000       Go
Level 2 everywhere                          allgaeu_2026-12-13.json        38       2400       Go
Level 4 always No-go                        allgaeu_2026-12-14.json        20       2400       No-go
Level 3 below limit, 30 deg                 allgaeu_2026-12-14.json        30       1800       No-go
AC-02 no bulletin, never Go                 NONE                           25       2100       Cannot be verified
AC-02 no bulletin, flat tour                NONE                           10       1500       Cannot be verified

AC-01 reason names level, band and slope
    [Template]    NONE
    Check Tour With Bulletin    allgaeu_2026-12-12.json    35    2400
    Result Should Be            No-go
    Reason Should Contain       level 3    above 2,000 m    35°    ≥ 30°

*** Keywords ***
Tour Should Get Result
    [Arguments]    ${bulletin}    ${slope}    ${highest}    ${expected}
    Check Tour With Bulletin    ${bulletin}    ${slope}    ${highest}
    Result Should Be    ${expected}
