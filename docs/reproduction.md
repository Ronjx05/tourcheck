# Reproduction by a second team member

Steps: README sections "Setup" and "Reproduce the verified change", in a fresh environment (new clone, new virtual environment), not on the computer where the code was written.

| Who | Date | Computer / Python | 0fae4a1 | 5b3ed66 | 50ca51d | v2.0-demo | Web prototype cases (README) |
|---|---|---|---|---|---|---|---|
| Viktoriia Furman | 15.12.2026, ~11:50 | fresh clone + new virtual environment in an AI assistant's Linux environment, run on her behalf (not her own laptop); Python 3.13, Robot Framework 7.1.1 | 18/22 ✔ | 22/22 ✔ | 27/27 ✔ | 27/27 ✔ (checked on main 6b8b32f, tag not set yet) | 35° No-go ✔ · 29° Go ✔ · Zillertal Cannot be verified ✔ · 5,000 m Check input ✔ |
| Sarah Gehring | | | | | | | |

Expected: 18/22 · 22/22 · 27/27 · 27/27. Problems and how we solved them:

- Viktoriia: the tag `v2.0-demo` did not exist yet when she ran the steps (it is set on the final commit before submission), so she used the current `main`. Nothing else differed.
