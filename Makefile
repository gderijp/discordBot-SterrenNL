.PHONY: up down up-detached

up:
	docker compose up --build

up-detached:
	docker compose up --build -d

down:
	docker compose down