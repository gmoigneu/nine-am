# nine-am · the silent DST bug, in both languages
# Every target runs Python first, then Node. Same seed, same verdict.

.PHONY: setup unit validate validate-naive lint gate simulate simulate-fixed verify

setup:
	$(MAKE) -C python setup
	$(MAKE) -C node setup

unit:            ## the suite the agent shipped: green in both languages
	$(MAKE) -C python unit
	$(MAKE) -C node unit

validate:        ## the Bet's Signal vs the fixed scheduler: green
	$(MAKE) -C python validate
	$(MAKE) -C node validate

validate-naive:  ## the Bet's Signal vs the shipped code: the postmortem, early
	-$(MAKE) -C python validate-naive
	-$(MAKE) -C node validate-naive

lint:            ## everything except the museum exhibits
	$(MAKE) -C python lint
	$(MAKE) -C node lint

gate:            ## the ratchet made literal: ADR-0004 vs the original sin
	-$(MAKE) -C python gate
	-$(MAKE) -C node gate

simulate:        ## the year 2026, as it actually happened
	$(MAKE) -C python simulate
	$(MAKE) -C node simulate

simulate-fixed:
	$(MAKE) -C python simulate-fixed
	$(MAKE) -C node simulate-fixed

verify:          ## definition of done (AGENTS.md)
	$(MAKE) -C python verify
	$(MAKE) -C node verify
