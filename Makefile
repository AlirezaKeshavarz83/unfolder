.PHONY: install run check deploy-check clean

PORT ?= 8000

install:
	./scripts/install.sh

run:
	./scripts/run.sh $(PORT)

check:
	./scripts/check.sh

deploy-check: check
	./scripts/deploy-check.sh

clean:
	find . -name .DS_Store -delete
	find . -name __pycache__ -type d -prune -exec rm -rf {} +
