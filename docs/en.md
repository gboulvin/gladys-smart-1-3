# smart #1 / #3

Monitor your smart #1 / #3 electric car in Gladys: battery, range, charging, doors, lock and odometer.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **smart #1 / #3** and click **Install**. Wait for the container to start.

## Configuration

Open the **Configuration** tab and enter the e-mail and password of your smart account (the one of the smart app). Pick a refresh interval (5 minutes by default; shorter intervals may keep the car awake and drain its 12 V battery). Save, then click **Test the connection**. The integration talks to the smart cloud only: no local connection exists.

## Usage

Open the **Discovery** tab: each car of the account is offered as a device with its battery level, range, charging, plugged-in, lock, door, odometer and interior temperature. The values are read-only.

## Scenes and dashboards

**Triggers**: _Charging started_, _Charging stopped_, _Battery low (under 20 %)_, each with a vehicle filter and the variables `battery_level` and `range_km`. **Action**: _Refresh a vehicle_ reads the car now and returns its battery level, range and charging state. **Widget**: _Vehicles_ shows the battery and range live, the charging, plugged-in and lock states, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-smart-1-3/issues). This integration is not affiliated with smart Automobile.
