# Tsira: find the lower-risk road in Lagos

**The rain starts. Your usual road heads past low ground and water. Do you still take it?**

Tsira puts a lower-flood-risk route beside the fastest one, shows what the detour costs, and names the risky stretches, so you can decide before you leave.

### [Try it live: tsira.vercel.app](https://tsira.vercel.app/)

> Modelled estimate, not validated against flood records. It is not live sensor data or a safety guarantee.

![Tsira comparing the fastest and lower-risk routes from Yaba to Victoria Island](screenshot.png)

*Yaba to Victoria Island: the green route avoids 3.2 km of modelled high-risk road for 1.9 km extra.*

## Test it in one minute

1. Open the app and tap **Yaba to Victoria Island**.
2. Compare the dashed orange route (fastest) with the solid green route (lower-risk).
3. Move the rain slider from 0 to 50 mm/hr.
4. Switch between **Sedan or danfo** and **SUV**.
5. Tap **Use live Lagos forecast**.
6. Tap **Report a flooded road**, then tap a road on a route.

No login or API key is needed.

## Features

- Fastest and lower-risk routes on one map
- Rain slider, or the peak hour in the next 24 hours of forecast
- Sedan/danfo and SUV modes
- Example trips, area search, tap-to-set points and device location
- Extra distance and time, high-risk road difference and peak risk
- Up to three risky stretches, with elevation and main factor
- Road reports that reroute you (kept only on your device until reload)
- Copy a route summary for WhatsApp

## How the risk score works

Each road segment has four factors:

| Factor | Weight |
|---|---|
| Low elevation | 40% |
| Closeness to water | 30% |
| Flat ground | 15% |
| Road type | 15% |

The weighted score is multiplied by `rain / 30` (capped at 1.3), with a maximum risk of 1. Bridges are treated as dry. These weights are assumptions, not a trained model.

Both routes use Dijkstra's algorithm. The fastest route minimises travel time without traffic. The lower-risk route multiplies each segment's time by `1 + a × risk²`, where `a` is 8 for sedans and 3 for SUVs. A segment counts as high-risk from 0.5 for sedans and 0.65 for SUVs.

## Data

| Data | Source |
|---|---|
| Roads, bridges and water | OpenStreetMap, via OSMnx |
| Elevation | Copernicus 30 m elevation model |
| Rain forecast | Open-Meteo |
| Background map | OpenStreetMap tiles |

The data was prepared in Python on Google Colab and saved as `tsira.json`. The app itself is plain HTML, CSS and JavaScript with Leaflet.

## Run locally

```bash
python -m http.server
```

Run it in the project folder, then open http://localhost:8000.

## Limitations

- Covers only part of Lagos.
- Elevation includes buildings and trees, so some heights read high.
- Drainage, tides and live traffic are not modelled.
- The forecast is taken at a single point for the whole area.
- A lower-risk route can still pass through flooded or high-risk roads.

## Author

**Ma'ajo Lawasanjo Nathan**  
[LinkedIn](https://www.linkedin.com/in/maajo-lawasanjo-nathan/)
