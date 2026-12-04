# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-04

### Added

- First version of the smart #1 / #3 integration, created from the Gladys JavaScript template.
- One device per vehicle of the smart account: battery level, range, charging, plugged in, lock, door, odometer and interior temperature (read-only, cloud).
- Scene triggers `charging_started`, `charging_stopped` and `battery_low`, scene action `refresh_vehicle`, dashboard widget `vehicles_status`, and a "Test the connection" button.
- Manifest texts, messages and documentation in English, French, German and Spanish; a cover drawn for the integration.
- The cloud client is written without access to a live smart account: its endpoints and field names are unverified against production.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The template demo devices, the Open-Meteo example, their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-smart-1-3/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-smart-1-3/releases/tag/v1.1.0
