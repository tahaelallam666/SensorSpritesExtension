import { BaseExtension } from './BaseExtension.js';

export const SensorSpritesExtensionID = 'SensorSpritesExtension';

export class SensorSpritesExtension extends BaseExtension {
    constructor(viewer, options) {
        super(viewer, options);

        this._onSpriteClicked = this._onSpriteClicked.bind(this);
        this._dbIdToRoom = new Map(); // Maps dbId to room name and type
        this._dataVizExt = null;
        this._styles = {}; // Different styles for different rooms

        // Different icons for each room type
        this._icons = {
            toolbar: 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/icons/sensor.svg',
            bedroom: 'https://img.icons8.com/color/48/000000/temperature.png',
            living: 'https://img.icons8.com/color/48/000000/temperature.png',
            kitchen: 'https://img.icons8.com/color/48/000000/temperature.png',
            bathroom: 'https://img.icons8.com/color/48/000000/temperature.png',
            salone: 'https://img.icons8.com/color/48/000000/temperature.png'
        };

        // Reference to the IoT histogram extension
        this._iotHistogramExt = null;
        this.solarThermalExt = null;
        this.bathroomExt = null;
        this.salonExt = null;
    }

    async load() {
        try {
            await super.load();

            // Get reference to IoT histogram extension
            this._iotHistogramExt = this.viewer.getExtension('IoTHistogramExtension');
            if (!this._iotHistogramExt) {
                console.warn('IoTHistogramExtension not found - charts will not work');
            }
            this.solarThermalExt = this.viewer.getExtension('SolarThermalExtension');
            if (!this.solarThermalExt) {
                console.warn('SolarThermalExtension not found - charts will not work');
            }
            this.bathroomExt = this.viewer.getExtension('EnergyConsumptionExtension');
            if (!this.bathroomExt) {
                console.warn('EnergyConsumptionExtension not found - charts will not work');
            }
            this.salonExt = this.viewer.getExtension('HistogramExtension');
            if (!this.salonExt) {
                console.warn('HistogramExtension not found - charts will not work');
            }

            // Load Data Visualization extension
            this._dataVizExt = await this.viewer.loadExtension('Autodesk.DataVisualization');
            if (!this._dataVizExt) {
                throw new Error('DataVisualization extension not available');
            }

            // Create styles for each room type
            this._styles = {
                bedroom: this._createVisualStyle('bedroom'),
                living: this._createVisualStyle('living'),
                kitchen: this._createVisualStyle('kitchen'),
                bathroom: this._createVisualStyle('bathroom'),
                salone: this._createVisualStyle('salone')
            };

            // Add event listener
            this.viewer.addEventListener(
                Autodesk.DataVisualization.Core.MOUSE_CLICK,
                this._onSpriteClicked
            );

            console.log(`${SensorSpritesExtensionID} extension loaded successfully`);
            return true;
        } catch (error) {
            console.error('Failed to load extension:', error);
            return false;
        }
    }

    unload() {
        this._clearSprites();
        
        if (this.viewer) {
            this.viewer.removeEventListener(
                Autodesk.DataVisualization.Core.MOUSE_CLICK,
                this._onSpriteClicked
            );
        }

        this._dataVizExt = null;
        this._styles = {};
        this._iotHistogramExt = null;
        this.solarThermalExt = null;
        this.bathroomExt = null;
        this.salonExt = null;

        return super.unload();
    }

    onModelLoaded(model) {
        super.onModelLoaded(model);
        this._createVirtualSensors();
    }

    _createVirtualSensors() {
        if (!this.viewer.model) return;

        // Get model bounding box to place sensors at logical positions
        const bbox = this.viewer.model.getBoundingBox();
        const center = new THREE.Vector3();
        bbox.getCenter(center);

        // Create virtual sensors for our 2 rooms
        const virtualSensors = [
            {
                id: 'bedroom-sensor',
                room: 'Bed Room',
                type: 'bedroom',
                location: {
                    x: center.x - 4.947,
                    y: center.y + 2.877,
                    z: center.z + 2.000
                }
            },
            {
                id: 'living-sensor',
                room: 'Living Room',
                type: 'living',
                location: {
                    x: center.x + 15,
                    y: center.y + 5,
                    z: center.z
                }
            },
            {
                id: 'kitchen-sensor',
                room: 'Kitchen',
                type: 'kitchen',
                location: {
                    x: center.x + 5,
                    y: center.y + 2,
                    z: center.z
                }
            },
            {
                id: 'bathroom-sensor',
                room: 'Bathroom',
                type: 'bathroom',
                location: {
                    x: center.x + 1,
                    y: center.y + 7,
                    z: center.z
                }
            },
             {
                id: 'salone-sensor',
                room: 'Salone',
                type: 'salone',
                location: {
                    x: center.x + 9,
                    y: center.y + 17,
                    z: center.z
                }
            }


        ];

        this.dataView = {
            getSensors: () => new Map(virtualSensors.map(sensor => [sensor.id, sensor]))
        };

        this._refreshSprites();
    }

    async _onSpriteClicked(ev) {
        if (!ev?.dbId) return;
        
        const roomInfo = this._dbIdToRoom.get(ev.dbId);
        if (roomInfo.room === 'Bed Room' || roomInfo.room === 'Living Room') {
        const ext = this.viewer.getExtension('IoTHistogramExtension');
        if (ext && ext._panel) {
            ext._panel.setVisible(true);
            if (ext.startRealTimeUpdates) {
                ext.startRealTimeUpdates();
            }
            if (ext._button) {
                ext._button.setState(Autodesk.Viewing.UI.Button.State.ACTIVE);
            }
            this.viewer.isolate([ev.dbId]);
        }
    }
    else if (roomInfo.room === 'Kitchen') {
    const ext = this.viewer.getExtension('SolarThermalExtension');
    if (ext && ext._panel) {
        ext._panel.setVisible(true);
        if (ext._button) {
            ext._button.setState(Autodesk.Viewing.UI.Button.State.ACTIVE);
        }
        this.viewer.isolate([ev.dbId]);
    }
    }
    else if (roomInfo.room === 'Bathroom') {
    const ext = this.viewer.getExtension('EnergyConsumptionExtension');
    if (ext && ext._panel) {
        ext._panel.setVisible(true);
        if (ext._button) {
            ext._button.setState(Autodesk.Viewing.UI.Button.State.ACTIVE);
        }
        this.viewer.isolate([ev.dbId]);
    }
    }
    else if (roomInfo.room === 'Salone') {
    const ext = this.viewer.getExtension('HistogramExtension');
    if (ext && ext._panel) {
        ext._panel.setVisible(true);
        if (ext._button) {
            ext._button.setState(Autodesk.Viewing.UI.Button.State.ACTIVE);
        }
        this.viewer.isolate([ev.dbId]);
    }
    }
    }

    _clearSprites() {
        if (this._dataVizExt) {
            this._dataVizExt.removeAllViewables();
        }
        this._dbIdToRoom.clear();
    }

    _refreshSprites() {
        if (!this._dataVizExt || !this.dataView) return;

        this._clearSprites();

        const viewableData = new Autodesk.DataVisualization.Core.ViewableData();
        viewableData.spriteSize = 32;

        let dbid = 1000000;
        const sensors = this.dataView.getSensors();
        
        if (!sensors || !sensors.size) {
            console.warn('No sensors data available');
            return;
        }

        for (const [sensorId, sensor] of sensors.entries()) {
            if (!sensor?.location) {
                console.warn(`Sensor ${sensorId} missing location data`);
                continue;
            }

            this._dbIdToRoom.set(dbid, {
                room: sensor.room,
                type: sensor.type
            });
            
            const viewable = new Autodesk.DataVisualization.Core.SpriteViewable(
                new THREE.Vector3(
                    sensor.location.x,
                    sensor.location.y,
                    sensor.location.z
                ),
                this._styles[sensor.type],
                dbid++
            );
            viewableData.addViewable(viewable);
        }

        viewableData.finish()
            .then(() => this._dataVizExt.addViewables(viewableData))
            .catch(console.error);
    }

    _createVisualStyle(roomType) {
        const DataVizCore = Autodesk.DataVisualization.Core;
        const colors = {
            bedroom: 0x2196F3,    // Blue
            living: 0x4CAF50,      // Green
            kitchen: 0xFFC107,   // Yellow
            bathroom: 0xFFC103,   // Yellow
            salone: 0xFF5730     // Orange
        };
        
        return new DataVizCore.ViewableStyle(
            DataVizCore.ViewableType.SPRITE,
            new THREE.Color(colors[roomType]),
            this._icons[roomType]
        );
    }
}

Autodesk.Viewing.theExtensionManager.registerExtension(
    SensorSpritesExtensionID,
    SensorSpritesExtension
);