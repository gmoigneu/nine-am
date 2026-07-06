VENV := .venv
PY := $(VENV)/bin/python

.PHONY: setup unit validate validate-naive lint gate simulate simulate-fixed verify

$(PY):
	python3 -m venv $(VENV)
	$(VENV)/bin/pip -q install pytest hypothesis ruff

setup: $(PY)

unit: $(PY)            ## the suite the agent shipped: green
	$(PY) -m pytest tests/unit -v

validate: $(PY)        ## the Bet's Signal against the fixed scheduler: green
	SCHEDULER=fixed $(PY) -m pytest tests/validation -v

validate-naive: $(PY)  ## the Bet's Signal against the shipped code: the postmortem, early
	SCHEDULER=naive $(PY) -m pytest tests/validation/test_year.py -v

lint: $(PY)            ## everything except the museum exhibit
	$(VENV)/bin/ruff check nineam tests --exclude nineam/naive.py

gate: $(PY)            ## the ratchet made literal: DTZ rules vs the original sin
	$(VENV)/bin/ruff check --select DTZ nineam/naive.py

simulate: $(PY)        ## the year 2026, as it actually happened
	$(PY) -m nineam.simulate --scheduler naive

simulate-fixed: $(PY)
	$(PY) -m nineam.simulate --scheduler fixed

verify: lint unit validate  ## definition of done (AGENTS.md)
