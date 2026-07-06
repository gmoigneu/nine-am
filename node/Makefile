.PHONY: setup unit validate validate-naive lint gate typecheck simulate simulate-fixed verify

setup:
	npm install

unit:            ## the suite the agent shipped: green
	npm run unit

validate:        ## the Bet's Signal against the fixed scheduler: green
	npm run validate

validate-naive:  ## the Bet's Signal against the shipped code: the postmortem, early
	npm run validate:naive

lint:            ## everything except the museum exhibit
	npm run lint

gate:            ## the ratchet made literal: the wall-clock ban vs the original sin
	npm run gate

typecheck:
	npm run typecheck

simulate:        ## the year 2026, as it actually happened
	npm run simulate

simulate-fixed:
	npm run simulate:fixed

verify: lint typecheck unit validate  ## definition of done (AGENTS.md)
