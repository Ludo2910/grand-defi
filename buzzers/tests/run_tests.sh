#!/bin/sh
# Compile et lance les tests de la logique des buzzers (aucune carte nécessaire).
set -e
cd "$(dirname "$0")"
g++ -std=c++17 -Wall -Wextra -O2 -fsanitize=address,undefined test_logic.cpp -o /tmp/gd_test_logic
/tmp/gd_test_logic
