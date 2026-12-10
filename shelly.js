class ShellyRelayMaster {
	constructor(relayCount, inputCount, sendRequest) {
		this.relayCount = relayCount
		this.inputCount = inputCount
		this.sendRequest = sendRequest

		this.relayStates = []
		this.inputStates = []
		this.relayTempsCelsius = []
		this.relayTempsFahrenheit = []
	}

	parseIncomingData(data) {
		if (data.result != null) {
			for (let i = 0; i < this.relayCount; i++) {
				const switchKey = `switch:${i}`
				if (data.result[switchKey] !== undefined) {
					const switchData = data.result[switchKey]

					if (switchData.output !== undefined) {
						this.relayStates[i] = switchData.output
					}
					if (switchData.temperature !== undefined) {
						this.relayTempsCelsius[i] = switchData.temperature.tC
						this.relayTempsFahrenheit[i] = switchData.temperature.tF
					}
				}
			}
		}
		if (data.method == 'NotifyStatus') {
			for (let i = 0; i < this.relayCount; i++) {
				const switchKey = `switch:${i}`
				if (data.params[switchKey]) {
					if (data.params[switchKey].output !== undefined) {
						this.relayStates[i] = data.params[switchKey].output
					}
					if (data.params[switchKey].temperature !== undefined) {
						this.relayTempsCelsius[i] = data.params[switchKey].temperature.tC
						this.relayTempsFahrenheit[i] = data.params[switchKey].temperature.tF
					}
				}
			}
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.params[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.params[inputKey].state
				}
			}
		}
	}

	switchRelay(relayId, state) {
		this.sendRequest('Switch.Set', {
			id: relayId,
			on: state == 0 ? true : false,
		})
	}

	getVariableValues() {
		const variableValues = {}

		// Relay states
		for (let i = 0; i < this.relayCount; i++) {
			variableValues[`relay_${i + 1}_state`] = this.relayStates[i]
			variableValues[`relay_${i + 1}_temp_c`] = this.relayTempsCelsius[i]
			variableValues[`relay_${i + 1}_temp_f`] = this.relayTempsFahrenheit[i]
		}

		// Input states
		for (let i = 0; i < this.inputCount; i++) {
			variableValues[`input_${i + 1}_state`] = this.inputStates[i] != undefined ? this.inputStates[i] : false
		}

		return variableValues
	}

	getVariableDefinitions() {
		const variables = []

		for (let i = 0; i < this.relayCount; i++) {
			variables.push({
				name: `Relay ${i + 1} State`,
				variableId: `relay_${i + 1}_state`,
			})
			variables.push({
				name: `Relay ${i + 1} Temperature (°C)`,
				variableId: `relay_${i + 1}_temp_c`,
			})
			variables.push({
				name: `Relay ${i + 1} Temperature (°F)`,
				variableId: `relay_${i + 1}_temp_f`,
			})
		}

		for (let i = 0; i < this.inputCount; i++) {
			variables.push({
				name: `Input ${i + 1} State`,
				variableId: `input_${i + 1}_state`,
			})
		}

		return variables
	}

	getFeedbackDefinitions() {
		const inputOptions = Array.from({ length: this.inputCount }, (_, index) => ({
			id: index,
			label: `Input ${index + 1}`,
		}))

		const relayOptions = Array.from({ length: this.relayCount }, (_, index) => ({
			id: index,
			label: `Relay ${index + 1}`,
		}))

		return {
			relayState: {
				type: 'boolean',
				name: 'Relay state',
				description: 'Get the state of a relay',
				options: [
					{
						type: 'dropdown',
						label: 'Relay',
						id: 'selectedRelay',
						default: 0,
						choices: relayOptions,
					},
				],
				callback: (feedback) => {
					return this.relayStates[feedback.options.selectedRelay]
				},
			},
			inputState: {
				type: 'boolean',
				name: 'Input state',
				description: 'Feedback on the Shelly inputs',
				options: [
					{
						type: 'dropdown',
						label: 'Input',
						id: 'selectedInput',
						default: 0,
						choices: inputOptions,
					},
				],
				callback: (feedback) => {
					return this.inputStates[feedback.options.selectedInput]
				},
			},
			relayTemp: {
				type: 'advanced',
				name: 'Relay temperature',
				description: 'Get the temperature of a relay',
				options: [
					{
						type: 'dropdown',
						label: 'Relay',
						id: 'selectedRelay',
						default: 0,
						choices: relayOptions,
					},
					{
						type: 'dropdown',
						label: 'Temperature format',
						id: 'selectedTempFormat',
						default: 0,
						choices: [
							{ id: 0, label: 'Celsius' },
							{ id: 1, label: 'Fahrenheit' },
						],
					},
				],
				callback: (feedback) => {
					switch (feedback.options.selectedTempFormat) {
						case 0:
							return {
								text: this.relayTempsCelsius[feedback.options.selectedRelay],
							}
						case 1:
							return {
								text: this.relayTempsFahrenheit[feedback.options.selectedRelay],
							}
						default:
							return {
								text: this.relayTempsCelsius[feedback.options.selectedRelay],
							}
					}
				},
			},
		}
	}

	getActionDefinitions() {
		const relayOptions = Array.from({ length: this.relayCount }, (_, index) => ({
			id: index,
			label: `Relay ${index + 1}`,
		}))

		const stateOptions = [
			{ id: 0, label: 'On' },
			{ id: 1, label: 'Off' },
		]

		return {
			switchRelay: {
				name: 'Set relay state',
				description: 'Turn on/off a relay',
				options: [
					{
						type: 'dropdown',
						label: 'Relay',
						id: 'selectedRelay',
						default: 0,
						choices: relayOptions,
					},
					{
						type: 'dropdown',
						label: 'Relay State',
						id: 'selectedRelayState',
						default: 0,
						choices: stateOptions,
					},
				],
				callback: async (action) => {
					this.switchRelay(action.options.selectedRelay, action.options.selectedRelayState)
				},
			},
			toggleRelay: {
				name: 'Toggle relay state',
				description: 'Toggle a relay',
				options: [
					{
						type: 'dropdown',
						label: 'Relay',
						id: 'selectedRelay',
						default: 0,
						choices: relayOptions,
					},
				],
				callback: async (action) => {
					if (this.relayStates[action.options.selectedRelay] === undefined) {
						this.relayStates[action.options.selectedRelay] = false
					}
					const targetState = this.relayStates[action.options.selectedRelay] == true ? 1 : 0
					this.switchRelay(action.options.selectedRelay, targetState)
				},
			},
		}
	}
}

class ShellyRelayMasterPM extends ShellyRelayMaster {
	constructor(relayCount, inputCount, sendRequest) {
		super(relayCount, inputCount, sendRequest)
		this.powerConsumptions = []
		this.overpowerStates = []
	}

	parseIncomingData(data) {
		super.parseIncomingData(data)
		if (data.result != null) {
			for (let i = 0; i < this.relayCount; i++) {
				const switchKey = `switch:${i}`
				const switchData = data.result[switchKey]

				if (switchData !== null && switchData?.apower !== undefined) {
					this.powerConsumptions[i] = switchData.apower
				}
			}
		}
		if (data.method != null && data.method == 'NotifyStatus') {
			for (let i = 0; i < this.relayCount; i++) {
				const switchKey = `switch:${i}`
				const switchData = data.params[switchKey]

				if (switchData !== null && switchData?.apower !== undefined) {
					this.powerConsumptions[i] = switchData.apower
				}
			}
		}
	}

	getVariableValues() {
		const existingValues = super.getVariableValues()
		const variableValues = {}

		// Relay states
		for (let i = 0; i < this.relayCount; i++) {
			variableValues[`relay_${i + 1}_consumption`] = this.powerConsumptions[i]
			variableValues[`relay_${i + 1}_overpower`] = this.overpowerStates[i]
		}

		// Input states
		// Input states are handled by super.getVariableValues()

		return { ...existingValues, ...variableValues }
	}

	getVariableDefinitions() {
		const existingVars = super.getVariableDefinitions()
		const variables = []

		// Relay States
		for (let i = 0; i < this.relayCount; i++) {
			variables.push({
				name: `Relay ${i + 1} Power Consumption`,
				variableId: `relay_${i + 1}_consumption`,
			})
			variables.push({
				name: `Relay ${i + 1} Overpower State`,
				variableId: `relay_${i + 1}_overpower`,
			})
		}

		return [...existingVars, ...variables]
	}

	getFeedbackDefinitions() {
		const relayOptions = Array.from({ length: this.relayCount }, (_, index) => ({
			id: index,
			label: `Relay ${index + 1}`,
		}))
		const newFeedbacks = {
			powerConsumption: {
				type: 'advanced',
				name: 'Power consumption',
				description: 'Displays the current power consumption of a relay',
				options: [
					{
						type: 'dropdown',
						label: 'Relay',
						id: 'selectedRelay',
						default: 0,
						choices: relayOptions,
					},
				],
				callback: (feedback) => {
					return {
						text: this.powerConsumptions[feedback.options.selectedRelay] + ' W',
					}
				},
			},
		}
		const oldFeedbacks = super.getFeedbackDefinitions()
		Object.assign(oldFeedbacks, newFeedbacks)
		return oldFeedbacks
	}
}

class ShellyMasterCover {
	constructor(coverCount, inputCount, sendRequest) {
		this.coverCount = coverCount
		this.inputCount = inputCount
		this.sendRequest = sendRequest
		this.coverPositions = []
		this.coverStates = []
		this.powerConsumptions = []
		this.inputStates = []
	}

	getVariableDefinitions() {
		const variables = []

		for (let i = 0; i < this.coverCount; i++) {
			variables.push({
				name: `Cover ${i + 1} State`,
				variableId: `cover_${i + 1}_state`,
			})
			variables.push({
				name: `Cover ${i + 1} Position`,
				variableId: `cover_${i + 1}_position`,
			})
			variables.push({
				name: `Cover ${i + 1} Power Consumption`,
				variableId: `cover_${i + 1}_consumption`,
			})
		}

		for (let i = 0; i < this.inputCount; i++) {
			variables.push({
				name: `Input ${i + 1} State`,
				variableId: `input_${i + 1}_state`,
			})
		}

		return variables
	}

	getVariableValues() {
		const variableValues = {}

		for (let i = 0; i < this.coverCount; i++) {
			variableValues[`cover_${i + 1}_state`] = this.coverStates[i]
			variableValues[`cover_${i + 1}_position`] = this.coverPositions[i]
			variableValues[`cover_${i + 1}_consumption`] = this.powerConsumptions[i]
		}

		for (let i = 0; i < this.inputCount; i++) {
			variableValues[`input_${i + 1}_state`] = this.inputStates[i] != undefined ? this.inputStates[i] : false
		}

		return variableValues
	}

	parseIncomingData(data) {
		if (data.result != null) {
			for (let i = 0; i < this.coverCount; i++) {
				const coverKey = `cover:${i}`
				const coverData = data.result[coverKey]

				if (coverData !== null && coverData?.current_pos !== undefined) {
					this.coverPositions[i] = coverData.current_pos
				}
				if (coverData !== null && coverData?.state !== undefined) {
					this.coverStates[i] = coverData.state
				}
				if (coverData !== null && coverData?.apower !== undefined) {
					this.powerConsumptions[i] = coverData.apower
				}
			}
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.result[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.result[inputKey].state
				}
			}
		}
		if (data.method != null && data.method == 'NotifyStatus') {
			for (let i = 0; i < this.coverCount; i++) {
				const coverKey = `cover:${i}`
				const coverData = data.params[coverKey]

				if (coverData !== null && coverData?.apower !== undefined) {
					this.powerConsumptions[i] = coverData.apower
				}
				if (coverData !== null && coverData?.current_pos !== undefined) {
					this.coverPositions[i] = coverData.current_pos
				}
				if (coverData !== null && coverData?.state !== undefined) {
					this.coverStates[i] = coverData.state
				}
			}
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.params[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.params[inputKey].state
				}
			}
		}
	}

	openCover(coverId) {
		this.sendRequest('Cover.Open', {
			id: coverId,
		})
	}

	closeCover(coverId) {
		this.sendRequest('Cover.Close', {
			id: coverId,
		})
	}
	stopCover(coverId) {
		this.sendRequest('Cover.Stop', {
			id: coverId,
		})
	}
	goToPosition(coverId, pos) {
		this.sendRequest('Cover.GoToPosition', {
			id: coverId,
			pos: pos,
		})
	}

	getActionDefinitions() {
		const coverOptions = Array.from({ length: this.coverCount }, (_, index) => ({
			id: index,
			label: `Cover ${index + 1}`,
		}))

		const actionOptions = [
			{ id: 0, label: 'Open' },
			{ id: 1, label: 'Close' },
			{ id: 2, label: 'Stop' },
		]

		return {
			moveCover: {
				name: 'Open/Close/Stop Cover',
				description: 'Open, Close or Stop a cover',
				options: [
					{
						type: 'dropdown',
						label: 'Cover',
						id: 'selectedCover',
						default: 0,
						choices: coverOptions,
					},
					{
						type: 'dropdown',
						label: 'Action',
						id: 'selectedAction',
						default: 0,
						choices: actionOptions,
					},
				],
				callback: async (action) => {
					switch (action.options.selectedAction) {
						case 0:
							this.openCover(action.options.selectedCover)
							break
						case 1:
							this.closeCover(action.options.selectedCover)
							break
						case 2:
							this.stopCover(action.options.selectedCover)
							break
					}
				},
			},
			goToPos: {
				name: 'Go to position',
				description: 'Move the cover to a specific position',
				options: [
					{
						type: 'dropdown',
						label: 'Cover',
						id: 'selectedCover',
						default: 0,
						choices: coverOptions,
					},
					{
						type: 'number',
						label: 'Position (%)',
						id: 'targetPosition',
						default: 50,
						min: 0,
						max: 100,
					},
				],
				callback: async (action) => {
					this.goToPosition(action.options.selectedCover, action.options.targetPosition)
				},
			},
		}
	}

	getFeedbackDefinitions() {
		const inputOptions = Array.from({ length: this.inputCount }, (_, index) => ({
			id: index,
			label: `Input ${index + 1}`,
		}))

		const coverOptions = Array.from({ length: this.coverCount }, (_, index) => ({
			id: index,
			label: `Cover ${index + 1}`,
		}))

		const coverStateOptions = [
			{ id: 0, label: 'Opening' },
			{ id: 1, label: 'Open' },
			{ id: 2, label: 'Closing' },
			{ id: 3, label: 'Closed' },
			{ id: 4, label: 'Stopped' },
		]

		return {
			coverPosition: {
				type: 'advanced',
				name: 'Cover position',
				description: 'Get the current position of a cover',
				options: [
					{
						type: 'dropdown',
						label: 'Cover',
						id: 'selectedCover',
						default: 0,
						choices: coverOptions,
					},
				],
				callback: (feedback) => {
					return {
						text: this.coverPositions[feedback.options.selectedCover] + '%',
					}
				},
			},
			coverState: {
				type: 'advanced',
				name: 'Cover state',
				description: 'Display the current state of a cover',
				options: [
					{
						type: 'dropdown',
						label: 'Cover',
						id: 'selectedCover',
						default: 0,
						choices: coverOptions,
					},
				],
				callback: (feedback) => {
					return { text: this.coverStates[feedback.options.selectedCover] }
				},
			},
			coverStateBool: {
				type: 'boolean',
				name: 'Cover state boolean',
				description: 'Check different cover states',
				options: [
					{
						type: 'dropdown',
						label: 'Cover',
						id: 'selectedCover',
						default: 0,
						choices: coverOptions,
					},
					{
						type: 'dropdown',
						label: 'Trigger on state',
						id: 'selectedCoverState',
						default: 0,
						choices: coverStateOptions,
					},
				],
				callback: (feedback) => {
					switch (feedback.options.selectedCoverState) {
						case 0:
							return this.coverStates[feedback.options.selectedCover] == 'opening' ? true : false
						case 1:
							return this.coverStates[feedback.options.selectedCover] == 'open' ? true : false
						case 2:
							return this.coverStates[feedback.options.selectedCover] == 'closing' ? true : false
						case 3:
							return this.coverStates[feedback.options.selectedCover] == 'closed' ? true : false
						case 4:
							return this.coverStates[feedback.options.selectedCover] == 'stopped' ? true : false
					}
				},
			},
			inputState: {
				type: 'boolean',
				name: 'Input state',
				description: 'Feedback on the Shelly inputs',
				options: [
					{
						type: 'dropdown',
						label: 'Input',
						id: 'selectedInput',
						default: 0,
						choices: inputOptions,
					},
				],
				callback: (feedback) => {
					return this.inputStates[feedback.options.selectedInput]
				},
			},
			powerConsumption: {
				type: 'advanced',
				name: 'Power consumption',
				description: 'Displays the current power consumption of a cover',
				options: [
					{
						type: 'dropdown',
						label: 'Cover',
						id: 'selectedCover',
						default: 0,
						choices: coverOptions,
					},
				],
				callback: (feedback) => {
					return {
						text: this.powerConsumptions[feedback.options.selectedCover] + ' W',
					}
				},
			},
		}
	}
}

class ShellyMasterInput {
	constructor(inputCount, sendRequest) {
		this.inputCount = inputCount
		this.sendRequest = sendRequest
		this.inputStates = []
	}

	parseIncomingData(data) {
		if (data.result != null) {
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.result[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.result[inputKey].state
				}
			}
		}
		if (data.method != null && data.method == 'NotifyStatus') {
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.params[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.params[inputKey].state
				}
			}
		}
	}

	getVariableValues() {
		const variableValues = {}

		// Input states
		for (let i = 0; i < this.inputCount; i++) {
			variableValues[`input_${i + 1}_state`] = this.inputStates[i] != undefined ? this.inputStates[i] : false
		}

		return variableValues
	}

	getVariableDefinitions() {
		const variables = []

		// Input states
		for (let i = 0; i < this.inputCount; i++) {
			variables.push({
				name: `Input ${i + 1} State`,
				variableId: `input_${i + 1}_state`,
			})
		}

		return variables
	}

	getActionDefinitions() {
		return {}
	}

	getFeedbackDefinitions() {
		const inputOptions = Array.from({ length: this.inputCount }, (_, index) => ({
			id: index,
			label: `Input ${index + 1}`,
		}))
		return {
			inputState: {
				type: 'boolean',
				name: 'Input state',
				description: 'Feedback on the Shelly inputs',
				options: [
					{
						type: 'dropdown',
						label: 'Input',
						id: 'selectedInput',
						default: 0,
						choices: inputOptions,
					},
				],
				callback: (feedback) => {
					return this.inputStates[feedback.options.selectedInput]
				},
			},
		}
	}
}

class ShellyMasterRGBCCT {
	constructor(inputCount, sendRequest) {
		this.inputCount = inputCount
		this.sendRequest = sendRequest

		this.rgbState = undefined
		this.rgbColor = [undefined, undefined, undefined]
		this.rgbBrightness = undefined
		this.rgbPower = undefined
		this.rgbTempCelsius = undefined
		this.rgbTempFahrenheit = undefined

		this.cctState = undefined
		this.cctBrightness = undefined
		this.cctTemperature = undefined
		this.cctPower = undefined
		this.cctTempCelsius = undefined
		this.cctTempFahrenheit = undefined

		this.inputStates = []
	}

	parseComponentData(rgbData, cctData) {
		if (rgbData != null) {
			if (rgbData.output !== undefined) {
				this.rgbState = rgbData.output
			}
			if (rgbData.rgb !== undefined) {
				this.rgbColor = rgbData.rgb
			}
			if (rgbData.brightness !== undefined) {
				this.rgbBrightness = rgbData.brightness
			}
			if (rgbData.apower !== undefined) {
				this.rgbPower = rgbData.apower
			}
			if (rgbData.temperature !== undefined) {
				this.rgbTempCelsius = rgbData.temperature.tC
				this.rgbTempFahrenheit = rgbData.temperature.tF
			}
		}
		if (cctData != null) {
			if (cctData.output !== undefined) {
				this.cctState = cctData.output
			}
			if (cctData.brightness !== undefined) {
				this.cctBrightness = cctData.brightness
			}
			if (cctData.ct !== undefined) {
				this.cctTemperature = cctData.ct
			}
			if (cctData.apower !== undefined) {
				this.cctPower = cctData.apower
			}
			if (cctData.temperature !== undefined) {
				this.cctTempCelsius = cctData.temperature.tC
				this.cctTempFahrenheit = cctData.temperature.tF
			}
		}
	}

	parseIncomingData(data) {
		if (data.result != null) {
			this.parseComponentData(data.result['rgb:0'], data.result['cct:0'])
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.result[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.result[inputKey].state
				}
			}
		}
		if (data.method == 'NotifyStatus') {
			this.parseComponentData(data.params['rgb:0'], data.params['cct:0'])
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.params[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.params[inputKey].state
				}
			}
		}
	}

	setRgbState(state) {
		this.sendRequest('RGB.Set', {
			id: 0,
			on: state == 0 ? true : false,
		})
	}

	setRgbColor(r, g, b) {
		this.sendRequest('RGB.Set', {
			id: 0,
			rgb: [r, g, b],
		})
	}

	setRgbBrightness(brightness) {
		this.sendRequest('RGB.Set', {
			id: 0,
			brightness: brightness,
		})
	}

	setCctState(state) {
		this.sendRequest('CCT.Set', {
			id: 0,
			on: state == 0 ? true : false,
		})
	}

	setCctBrightness(brightness) {
		this.sendRequest('CCT.Set', {
			id: 0,
			brightness: brightness,
		})
	}

	setCctTemperature(ct) {
		this.sendRequest('CCT.Set', {
			id: 0,
			ct: ct,
		})
	}

	getVariableValues() {
		const variableValues = {}

		variableValues['rgb_state'] = this.rgbState
		variableValues['rgb_red'] = this.rgbColor[0]
		variableValues['rgb_green'] = this.rgbColor[1]
		variableValues['rgb_blue'] = this.rgbColor[2]
		variableValues['rgb_brightness'] = this.rgbBrightness
		variableValues['rgb_consumption'] = this.rgbPower
		variableValues['rgb_temp_c'] = this.rgbTempCelsius
		variableValues['rgb_temp_f'] = this.rgbTempFahrenheit

		variableValues['cct_state'] = this.cctState
		variableValues['cct_brightness'] = this.cctBrightness
		variableValues['cct_temperature'] = this.cctTemperature
		variableValues['cct_consumption'] = this.cctPower
		variableValues['cct_temp_c'] = this.cctTempCelsius
		variableValues['cct_temp_f'] = this.cctTempFahrenheit

		for (let i = 0; i < this.inputCount; i++) {
			variableValues[`input_${i + 1}_state`] = this.inputStates[i] != undefined ? this.inputStates[i] : false
		}

		return variableValues
	}

	getVariableDefinitions() {
		const variables = []

		variables.push({ name: 'RGB State', variableId: 'rgb_state' })
		variables.push({ name: 'RGB Red', variableId: 'rgb_red' })
		variables.push({ name: 'RGB Green', variableId: 'rgb_green' })
		variables.push({ name: 'RGB Blue', variableId: 'rgb_blue' })
		variables.push({ name: 'RGB Brightness', variableId: 'rgb_brightness' })
		variables.push({ name: 'RGB Power Consumption', variableId: 'rgb_consumption' })
		variables.push({ name: 'RGB Temperature (°C)', variableId: 'rgb_temp_c' })
		variables.push({ name: 'RGB Temperature (°F)', variableId: 'rgb_temp_f' })

		variables.push({ name: 'CCT State', variableId: 'cct_state' })
		variables.push({ name: 'CCT Brightness', variableId: 'cct_brightness' })
		variables.push({ name: 'CCT Color Temperature (K)', variableId: 'cct_temperature' })
		variables.push({ name: 'CCT Power Consumption', variableId: 'cct_consumption' })
		variables.push({ name: 'CCT Temperature (°C)', variableId: 'cct_temp_c' })
		variables.push({ name: 'CCT Temperature (°F)', variableId: 'cct_temp_f' })

		for (let i = 0; i < this.inputCount; i++) {
			variables.push({
				name: `Input ${i + 1} State`,
				variableId: `input_${i + 1}_state`,
			})
		}

		return variables
	}

	getFeedbackDefinitions() {
		const inputOptions = Array.from({ length: this.inputCount }, (_, index) => ({
			id: index,
			label: `Input ${index + 1}`,
		}))

		return {
			rgbState: {
				type: 'boolean',
				name: 'RGB state',
				description: 'Get the on/off state of the RGB channel',
				options: [],
				callback: () => {
					return this.rgbState
				},
			},
			rgbColor: {
				type: 'advanced',
				name: 'RGB color',
				description: 'Displays the current RGB color as the button background color',
				options: [],
				callback: () => {
					const [r, g, b] = this.rgbColor
					return {
						bgcolor: ((r ?? 0) << 16) | ((g ?? 0) << 8) | (b ?? 0),
					}
				},
			},
			rgbBrightness: {
				type: 'advanced',
				name: 'RGB brightness',
				description: 'Displays the current RGB brightness',
				options: [],
				callback: () => {
					return { text: this.rgbBrightness + '%' }
				},
			},
			rgbPowerConsumption: {
				type: 'advanced',
				name: 'RGB power consumption',
				description: 'Displays the current power consumption of the RGB channel',
				options: [],
				callback: () => {
					return { text: this.rgbPower + ' W' }
				},
			},
			cctState: {
				type: 'boolean',
				name: 'CCT state',
				description: 'Get the on/off state of the CCT (white) channel',
				options: [],
				callback: () => {
					return this.cctState
				},
			},
			cctBrightness: {
				type: 'advanced',
				name: 'CCT brightness',
				description: 'Displays the current CCT brightness',
				options: [],
				callback: () => {
					return { text: this.cctBrightness + '%' }
				},
			},
			cctTemperature: {
				type: 'advanced',
				name: 'CCT color temperature',
				description: 'Displays the current CCT color temperature',
				options: [],
				callback: () => {
					return { text: this.cctTemperature + ' K' }
				},
			},
			cctPowerConsumption: {
				type: 'advanced',
				name: 'CCT power consumption',
				description: 'Displays the current power consumption of the CCT channel',
				options: [],
				callback: () => {
					return { text: this.cctPower + ' W' }
				},
			},
			inputState: {
				type: 'boolean',
				name: 'Input state',
				description: 'Feedback on the Shelly inputs',
				options: [
					{
						type: 'dropdown',
						label: 'Input',
						id: 'selectedInput',
						default: 0,
						choices: inputOptions,
					},
				],
				callback: (feedback) => {
					return this.inputStates[feedback.options.selectedInput]
				},
			},
		}
	}

	getActionDefinitions() {
		const stateOptions = [
			{ id: 0, label: 'On' },
			{ id: 1, label: 'Off' },
		]

		return {
			setRgbState: {
				name: 'RGB: Set state',
				description: 'Turn the RGB channel on or off',
				options: [
					{
						type: 'dropdown',
						label: 'State',
						id: 'selectedState',
						default: 0,
						choices: stateOptions,
					},
				],
				callback: async (action) => {
					this.setRgbState(action.options.selectedState)
				},
			},
			toggleRgbState: {
				name: 'RGB: Toggle state',
				description: 'Toggle the RGB channel on/off',
				options: [],
				callback: async () => {
					if (this.rgbState === undefined) {
						this.rgbState = false
					}
					const targetState = this.rgbState == true ? 1 : 0
					this.setRgbState(targetState)
				},
			},
			setRgbColor: {
				name: 'RGB: Set color',
				description: 'Set the RGB color',
				options: [
					{
						type: 'colorpicker',
						label: 'Color',
						id: 'selectedColor',
						default: 0xff0000,
						enableAlpha: false,
					},
				],
				callback: async (action) => {
					const color = action.options.selectedColor
					const r = (color >> 16) & 0xff
					const g = (color >> 8) & 0xff
					const b = color & 0xff
					this.setRgbColor(r, g, b)
				},
			},
			setRgbBrightness: {
				name: 'RGB: Set brightness',
				description: 'Set the brightness of the RGB channel',
				options: [
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'selectedBrightness',
						default: 100,
						min: 0,
						max: 100,
					},
				],
				callback: async (action) => {
					this.setRgbBrightness(action.options.selectedBrightness)
				},
			},
			setCctState: {
				name: 'CCT: Set state',
				description: 'Turn the CCT (white) channel on or off',
				options: [
					{
						type: 'dropdown',
						label: 'State',
						id: 'selectedState',
						default: 0,
						choices: stateOptions,
					},
				],
				callback: async (action) => {
					this.setCctState(action.options.selectedState)
				},
			},
			toggleCctState: {
				name: 'CCT: Toggle state',
				description: 'Toggle the CCT (white) channel on/off',
				options: [],
				callback: async () => {
					if (this.cctState === undefined) {
						this.cctState = false
					}
					const targetState = this.cctState == true ? 1 : 0
					this.setCctState(targetState)
				},
			},
			setCctBrightness: {
				name: 'CCT: Set brightness',
				description: 'Set the brightness of the CCT (white) channel',
				options: [
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'selectedBrightness',
						default: 100,
						min: 0,
						max: 100,
					},
				],
				callback: async (action) => {
					this.setCctBrightness(action.options.selectedBrightness)
				},
			},
			setCctTemperature: {
				name: 'CCT: Set color temperature',
				description: 'Set the white color temperature',
				options: [
					{
						type: 'number',
						label: 'Temperature (K)',
						id: 'selectedTemperature',
						default: 4000,
						min: 3000,
						max: 6500,
					},
				],
				callback: async (action) => {
					this.setCctTemperature(action.options.selectedTemperature)
				},
			},
		}
	}
}

class ShellyMasterLight {
	constructor(lightCount, inputCount, sendRequest) {
		this.lightCount = lightCount
		this.inputCount = inputCount
		this.sendRequest = sendRequest

		this.lightStates = []
		this.lightBrightness = []
		this.lightPower = []
		this.inputStates = []
	}

	parseIncomingData(data) {
		if (data.result != null) {
			for (let i = 0; i < this.lightCount; i++) {
				const lightKey = `light:${i}`
				const lightData = data.result[lightKey]

				if (lightData != null) {
					if (lightData.output !== undefined) {
						this.lightStates[i] = lightData.output
					}
					if (lightData.brightness !== undefined) {
						this.lightBrightness[i] = lightData.brightness
					}
					if (lightData.apower !== undefined) {
						this.lightPower[i] = lightData.apower
					}
				}
			}
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.result[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.result[inputKey].state
				}
			}
		}
		if (data.method == 'NotifyStatus') {
			for (let i = 0; i < this.lightCount; i++) {
				const lightKey = `light:${i}`
				const lightData = data.params[lightKey]

				if (lightData != null) {
					if (lightData.output !== undefined) {
						this.lightStates[i] = lightData.output
					}
					if (lightData.brightness !== undefined) {
						this.lightBrightness[i] = lightData.brightness
					}
					if (lightData.apower !== undefined) {
						this.lightPower[i] = lightData.apower
					}
				}
			}
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.params[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.params[inputKey].state
				}
			}
		}
	}

	setLightState(lightId, state) {
		this.sendRequest('Light.Set', {
			id: lightId,
			on: state == 0 ? true : false,
		})
	}

	setLightBrightness(lightId, brightness) {
		this.sendRequest('Light.Set', {
			id: lightId,
			brightness: brightness,
		})
	}

	getVariableValues() {
		const variableValues = {}

		for (let i = 0; i < this.lightCount; i++) {
			variableValues[`light_${i + 1}_state`] = this.lightStates[i]
			variableValues[`light_${i + 1}_brightness`] = this.lightBrightness[i]
			variableValues[`light_${i + 1}_consumption`] = this.lightPower[i]
		}

		for (let i = 0; i < this.inputCount; i++) {
			variableValues[`input_${i + 1}_state`] = this.inputStates[i] != undefined ? this.inputStates[i] : false
		}

		return variableValues
	}

	getVariableDefinitions() {
		const variables = []

		for (let i = 0; i < this.lightCount; i++) {
			variables.push({
				name: `Light ${i + 1} State`,
				variableId: `light_${i + 1}_state`,
			})
			variables.push({
				name: `Light ${i + 1} Brightness`,
				variableId: `light_${i + 1}_brightness`,
			})
			variables.push({
				name: `Light ${i + 1} Power Consumption`,
				variableId: `light_${i + 1}_consumption`,
			})
		}

		for (let i = 0; i < this.inputCount; i++) {
			variables.push({
				name: `Input ${i + 1} State`,
				variableId: `input_${i + 1}_state`,
			})
		}

		return variables
	}

	getFeedbackDefinitions() {
		const lightOptions = Array.from({ length: this.lightCount }, (_, index) => ({
			id: index,
			label: `Light ${index + 1}`,
		}))

		const inputOptions = Array.from({ length: this.inputCount }, (_, index) => ({
			id: index,
			label: `Input ${index + 1}`,
		}))

		return {
			lightState: {
				type: 'boolean',
				name: 'Light state',
				description: 'Get the state of a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: (feedback) => {
					return this.lightStates[feedback.options.selectedLight]
				},
			},
			lightBrightness: {
				type: 'advanced',
				name: 'Light brightness',
				description: 'Displays the current brightness of a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: (feedback) => {
					return { text: this.lightBrightness[feedback.options.selectedLight] + '%' }
				},
			},
			lightPowerConsumption: {
				type: 'advanced',
				name: 'Light power consumption',
				description: 'Displays the current power consumption of a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: (feedback) => {
					return { text: this.lightPower[feedback.options.selectedLight] + ' W' }
				},
			},
			inputState: {
				type: 'boolean',
				name: 'Input state',
				description: 'Feedback on the Shelly inputs',
				options: [
					{
						type: 'dropdown',
						label: 'Input',
						id: 'selectedInput',
						default: 0,
						choices: inputOptions,
					},
				],
				callback: (feedback) => {
					return this.inputStates[feedback.options.selectedInput]
				},
			},
		}
	}

	getActionDefinitions() {
		const lightOptions = Array.from({ length: this.lightCount }, (_, index) => ({
			id: index,
			label: `Light ${index + 1}`,
		}))

		const stateOptions = [
			{ id: 0, label: 'On' },
			{ id: 1, label: 'Off' },
		]

		return {
			setLightState: {
				name: 'Set light state',
				description: 'Turn on/off a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
					{
						type: 'dropdown',
						label: 'State',
						id: 'selectedState',
						default: 0,
						choices: stateOptions,
					},
				],
				callback: async (action) => {
					this.setLightState(action.options.selectedLight, action.options.selectedState)
				},
			},
			toggleLight: {
				name: 'Toggle light state',
				description: 'Toggle a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: async (action) => {
					if (this.lightStates[action.options.selectedLight] === undefined) {
						this.lightStates[action.options.selectedLight] = false
					}
					const targetState = this.lightStates[action.options.selectedLight] == true ? 1 : 0
					this.setLightState(action.options.selectedLight, targetState)
				},
			},
			setLightBrightness: {
				name: 'Set light brightness',
				description: 'Set the brightness of a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'selectedBrightness',
						default: 100,
						min: 0,
						max: 100,
					},
				],
				callback: async (action) => {
					this.setLightBrightness(action.options.selectedLight, action.options.selectedBrightness)
				},
			},
		}
	}
}

class ShellyMasterCCT {
	constructor(cctCount, inputCount, sendRequest) {
		this.cctCount = cctCount
		this.inputCount = inputCount
		this.sendRequest = sendRequest

		this.cctStates = []
		this.cctBrightness = []
		this.cctTemperatures = []
		this.cctPower = []
		this.inputStates = []
	}

	parseIncomingData(data) {
		if (data.result != null) {
			for (let i = 0; i < this.cctCount; i++) {
				const cctKey = `cct:${i}`
				const cctData = data.result[cctKey]

				if (cctData != null) {
					if (cctData.output !== undefined) {
						this.cctStates[i] = cctData.output
					}
					if (cctData.brightness !== undefined) {
						this.cctBrightness[i] = cctData.brightness
					}
					if (cctData.ct !== undefined) {
						this.cctTemperatures[i] = cctData.ct
					}
					if (cctData.apower !== undefined) {
						this.cctPower[i] = cctData.apower
					}
				}
			}
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.result[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.result[inputKey].state
				}
			}
		}
		if (data.method == 'NotifyStatus') {
			for (let i = 0; i < this.cctCount; i++) {
				const cctKey = `cct:${i}`
				const cctData = data.params[cctKey]

				if (cctData != null) {
					if (cctData.output !== undefined) {
						this.cctStates[i] = cctData.output
					}
					if (cctData.brightness !== undefined) {
						this.cctBrightness[i] = cctData.brightness
					}
					if (cctData.ct !== undefined) {
						this.cctTemperatures[i] = cctData.ct
					}
					if (cctData.apower !== undefined) {
						this.cctPower[i] = cctData.apower
					}
				}
			}
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.params[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.params[inputKey].state
				}
			}
		}
	}

	setCctState(cctId, state) {
		this.sendRequest('CCT.Set', {
			id: cctId,
			on: state == 0 ? true : false,
		})
	}

	setCctBrightness(cctId, brightness) {
		this.sendRequest('CCT.Set', {
			id: cctId,
			brightness: brightness,
		})
	}

	setCctTemperature(cctId, ct) {
		this.sendRequest('CCT.Set', {
			id: cctId,
			ct: ct,
		})
	}

	getVariableValues() {
		const variableValues = {}

		for (let i = 0; i < this.cctCount; i++) {
			variableValues[`cct_${i + 1}_state`] = this.cctStates[i]
			variableValues[`cct_${i + 1}_brightness`] = this.cctBrightness[i]
			variableValues[`cct_${i + 1}_temperature`] = this.cctTemperatures[i]
			variableValues[`cct_${i + 1}_consumption`] = this.cctPower[i]
		}

		for (let i = 0; i < this.inputCount; i++) {
			variableValues[`input_${i + 1}_state`] = this.inputStates[i] != undefined ? this.inputStates[i] : false
		}

		return variableValues
	}

	getVariableDefinitions() {
		const variables = []

		for (let i = 0; i < this.cctCount; i++) {
			variables.push({
				name: `CCT ${i + 1} State`,
				variableId: `cct_${i + 1}_state`,
			})
			variables.push({
				name: `CCT ${i + 1} Brightness`,
				variableId: `cct_${i + 1}_brightness`,
			})
			variables.push({
				name: `CCT ${i + 1} Color Temperature (K)`,
				variableId: `cct_${i + 1}_temperature`,
			})
			variables.push({
				name: `CCT ${i + 1} Power Consumption`,
				variableId: `cct_${i + 1}_consumption`,
			})
		}

		for (let i = 0; i < this.inputCount; i++) {
			variables.push({
				name: `Input ${i + 1} State`,
				variableId: `input_${i + 1}_state`,
			})
		}

		return variables
	}

	getFeedbackDefinitions() {
		const cctOptions = Array.from({ length: this.cctCount }, (_, index) => ({
			id: index,
			label: `CCT ${index + 1}`,
		}))

		const inputOptions = Array.from({ length: this.inputCount }, (_, index) => ({
			id: index,
			label: `Input ${index + 1}`,
		}))

		return {
			cctState: {
				type: 'boolean',
				name: 'CCT state',
				description: 'Get the on/off state of a CCT channel',
				options: [
					{
						type: 'dropdown',
						label: 'CCT',
						id: 'selectedCct',
						default: 0,
						choices: cctOptions,
					},
				],
				callback: (feedback) => {
					return this.cctStates[feedback.options.selectedCct]
				},
			},
			cctBrightness: {
				type: 'advanced',
				name: 'CCT brightness',
				description: 'Displays the current brightness of a CCT channel',
				options: [
					{
						type: 'dropdown',
						label: 'CCT',
						id: 'selectedCct',
						default: 0,
						choices: cctOptions,
					},
				],
				callback: (feedback) => {
					return { text: this.cctBrightness[feedback.options.selectedCct] + '%' }
				},
			},
			cctTemperature: {
				type: 'advanced',
				name: 'CCT color temperature',
				description: 'Displays the current color temperature of a CCT channel',
				options: [
					{
						type: 'dropdown',
						label: 'CCT',
						id: 'selectedCct',
						default: 0,
						choices: cctOptions,
					},
				],
				callback: (feedback) => {
					return { text: this.cctTemperatures[feedback.options.selectedCct] + ' K' }
				},
			},
			cctPowerConsumption: {
				type: 'advanced',
				name: 'CCT power consumption',
				description: 'Displays the current power consumption of a CCT channel',
				options: [
					{
						type: 'dropdown',
						label: 'CCT',
						id: 'selectedCct',
						default: 0,
						choices: cctOptions,
					},
				],
				callback: (feedback) => {
					return { text: this.cctPower[feedback.options.selectedCct] + ' W' }
				},
			},
			inputState: {
				type: 'boolean',
				name: 'Input state',
				description: 'Feedback on the Shelly inputs',
				options: [
					{
						type: 'dropdown',
						label: 'Input',
						id: 'selectedInput',
						default: 0,
						choices: inputOptions,
					},
				],
				callback: (feedback) => {
					return this.inputStates[feedback.options.selectedInput]
				},
			},
		}
	}

	getActionDefinitions() {
		const cctOptions = Array.from({ length: this.cctCount }, (_, index) => ({
			id: index,
			label: `CCT ${index + 1}`,
		}))

		const stateOptions = [
			{ id: 0, label: 'On' },
			{ id: 1, label: 'Off' },
		]

		return {
			setCctState: {
				name: 'Set CCT state',
				description: 'Turn a CCT channel on or off',
				options: [
					{
						type: 'dropdown',
						label: 'CCT',
						id: 'selectedCct',
						default: 0,
						choices: cctOptions,
					},
					{
						type: 'dropdown',
						label: 'State',
						id: 'selectedState',
						default: 0,
						choices: stateOptions,
					},
				],
				callback: async (action) => {
					this.setCctState(action.options.selectedCct, action.options.selectedState)
				},
			},
			toggleCctState: {
				name: 'Toggle CCT state',
				description: 'Toggle a CCT channel',
				options: [
					{
						type: 'dropdown',
						label: 'CCT',
						id: 'selectedCct',
						default: 0,
						choices: cctOptions,
					},
				],
				callback: async (action) => {
					if (this.cctStates[action.options.selectedCct] === undefined) {
						this.cctStates[action.options.selectedCct] = false
					}
					const targetState = this.cctStates[action.options.selectedCct] == true ? 1 : 0
					this.setCctState(action.options.selectedCct, targetState)
				},
			},
			setCctBrightness: {
				name: 'Set CCT brightness',
				description: 'Set the brightness of a CCT channel',
				options: [
					{
						type: 'dropdown',
						label: 'CCT',
						id: 'selectedCct',
						default: 0,
						choices: cctOptions,
					},
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'selectedBrightness',
						default: 100,
						min: 0,
						max: 100,
					},
				],
				callback: async (action) => {
					this.setCctBrightness(action.options.selectedCct, action.options.selectedBrightness)
				},
			},
			setCctTemperature: {
				name: 'Set CCT color temperature',
				description: 'Set the color temperature of a CCT channel',
				options: [
					{
						type: 'dropdown',
						label: 'CCT',
						id: 'selectedCct',
						default: 0,
						choices: cctOptions,
					},
					{
						type: 'number',
						label: 'Temperature (K)',
						id: 'selectedTemperature',
						default: 4000,
						min: 3000,
						max: 6500,
					},
				],
				callback: async (action) => {
					this.setCctTemperature(action.options.selectedCct, action.options.selectedTemperature)
				},
			},
		}
	}
}

class ShellyMasterRGBLight {
	constructor(lightCount, inputCount, sendRequest) {
		this.lightCount = lightCount
		this.inputCount = inputCount
		this.sendRequest = sendRequest

		this.rgbState = undefined
		this.rgbColor = [undefined, undefined, undefined]
		this.rgbBrightness = undefined
		this.rgbPower = undefined
		this.rgbTempCelsius = undefined
		this.rgbTempFahrenheit = undefined

		this.lightStates = []
		this.lightBrightness = []
		this.lightPower = []
		this.inputStates = []
	}

	parseRgbData(rgbData) {
		if (rgbData == null) {
			return
		}
		if (rgbData.output !== undefined) {
			this.rgbState = rgbData.output
		}
		if (rgbData.rgb !== undefined) {
			this.rgbColor = rgbData.rgb
		}
		if (rgbData.brightness !== undefined) {
			this.rgbBrightness = rgbData.brightness
		}
		if (rgbData.apower !== undefined) {
			this.rgbPower = rgbData.apower
		}
		if (rgbData.temperature !== undefined) {
			this.rgbTempCelsius = rgbData.temperature.tC
			this.rgbTempFahrenheit = rgbData.temperature.tF
		}
	}

	parseIncomingData(data) {
		if (data.result != null) {
			this.parseRgbData(data.result['rgb:0'])
			for (let i = 0; i < this.lightCount; i++) {
				const lightKey = `light:${i}`
				const lightData = data.result[lightKey]

				if (lightData != null) {
					if (lightData.output !== undefined) {
						this.lightStates[i] = lightData.output
					}
					if (lightData.brightness !== undefined) {
						this.lightBrightness[i] = lightData.brightness
					}
					if (lightData.apower !== undefined) {
						this.lightPower[i] = lightData.apower
					}
				}
			}
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.result[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.result[inputKey].state
				}
			}
		}
		if (data.method == 'NotifyStatus') {
			this.parseRgbData(data.params['rgb:0'])
			for (let i = 0; i < this.lightCount; i++) {
				const lightKey = `light:${i}`
				const lightData = data.params[lightKey]

				if (lightData != null) {
					if (lightData.output !== undefined) {
						this.lightStates[i] = lightData.output
					}
					if (lightData.brightness !== undefined) {
						this.lightBrightness[i] = lightData.brightness
					}
					if (lightData.apower !== undefined) {
						this.lightPower[i] = lightData.apower
					}
				}
			}
			for (let i = 0; i < this.inputCount; i++) {
				const inputKey = `input:${i}`
				if (data.params[inputKey]?.state !== undefined) {
					this.inputStates[i] = data.params[inputKey].state
				}
			}
		}
	}

	setRgbState(state) {
		this.sendRequest('RGB.Set', {
			id: 0,
			on: state == 0 ? true : false,
		})
	}

	setRgbColor(r, g, b) {
		this.sendRequest('RGB.Set', {
			id: 0,
			rgb: [r, g, b],
		})
	}

	setRgbBrightness(brightness) {
		this.sendRequest('RGB.Set', {
			id: 0,
			brightness: brightness,
		})
	}

	setLightState(lightId, state) {
		this.sendRequest('Light.Set', {
			id: lightId,
			on: state == 0 ? true : false,
		})
	}

	setLightBrightness(lightId, brightness) {
		this.sendRequest('Light.Set', {
			id: lightId,
			brightness: brightness,
		})
	}

	getVariableValues() {
		const variableValues = {}

		variableValues['rgb_state'] = this.rgbState
		variableValues['rgb_red'] = this.rgbColor[0]
		variableValues['rgb_green'] = this.rgbColor[1]
		variableValues['rgb_blue'] = this.rgbColor[2]
		variableValues['rgb_brightness'] = this.rgbBrightness
		variableValues['rgb_consumption'] = this.rgbPower
		variableValues['rgb_temp_c'] = this.rgbTempCelsius
		variableValues['rgb_temp_f'] = this.rgbTempFahrenheit

		for (let i = 0; i < this.lightCount; i++) {
			variableValues[`light_${i + 1}_state`] = this.lightStates[i]
			variableValues[`light_${i + 1}_brightness`] = this.lightBrightness[i]
			variableValues[`light_${i + 1}_consumption`] = this.lightPower[i]
		}

		for (let i = 0; i < this.inputCount; i++) {
			variableValues[`input_${i + 1}_state`] = this.inputStates[i] != undefined ? this.inputStates[i] : false
		}

		return variableValues
	}

	getVariableDefinitions() {
		const variables = []

		variables.push({ name: 'RGB State', variableId: 'rgb_state' })
		variables.push({ name: 'RGB Red', variableId: 'rgb_red' })
		variables.push({ name: 'RGB Green', variableId: 'rgb_green' })
		variables.push({ name: 'RGB Blue', variableId: 'rgb_blue' })
		variables.push({ name: 'RGB Brightness', variableId: 'rgb_brightness' })
		variables.push({ name: 'RGB Power Consumption', variableId: 'rgb_consumption' })
		variables.push({ name: 'RGB Temperature (°C)', variableId: 'rgb_temp_c' })
		variables.push({ name: 'RGB Temperature (°F)', variableId: 'rgb_temp_f' })

		for (let i = 0; i < this.lightCount; i++) {
			variables.push({
				name: `Light ${i + 1} State`,
				variableId: `light_${i + 1}_state`,
			})
			variables.push({
				name: `Light ${i + 1} Brightness`,
				variableId: `light_${i + 1}_brightness`,
			})
			variables.push({
				name: `Light ${i + 1} Power Consumption`,
				variableId: `light_${i + 1}_consumption`,
			})
		}

		for (let i = 0; i < this.inputCount; i++) {
			variables.push({
				name: `Input ${i + 1} State`,
				variableId: `input_${i + 1}_state`,
			})
		}

		return variables
	}

	getFeedbackDefinitions() {
		const lightOptions = Array.from({ length: this.lightCount }, (_, index) => ({
			id: index,
			label: `Light ${index + 1}`,
		}))

		const inputOptions = Array.from({ length: this.inputCount }, (_, index) => ({
			id: index,
			label: `Input ${index + 1}`,
		}))

		return {
			rgbState: {
				type: 'boolean',
				name: 'RGB state',
				description: 'Get the on/off state of the RGB channel',
				options: [],
				callback: () => {
					return this.rgbState
				},
			},
			rgbColor: {
				type: 'advanced',
				name: 'RGB color',
				description: 'Displays the current RGB color as the button background color',
				options: [],
				callback: () => {
					const [r, g, b] = this.rgbColor
					return {
						bgcolor: ((r ?? 0) << 16) | ((g ?? 0) << 8) | (b ?? 0),
					}
				},
			},
			rgbBrightness: {
				type: 'advanced',
				name: 'RGB brightness',
				description: 'Displays the current RGB brightness',
				options: [],
				callback: () => {
					return { text: this.rgbBrightness + '%' }
				},
			},
			rgbPowerConsumption: {
				type: 'advanced',
				name: 'RGB power consumption',
				description: 'Displays the current power consumption of the RGB channel',
				options: [],
				callback: () => {
					return { text: this.rgbPower + ' W' }
				},
			},
			lightState: {
				type: 'boolean',
				name: 'Light state',
				description: 'Get the state of a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: (feedback) => {
					return this.lightStates[feedback.options.selectedLight]
				},
			},
			lightBrightness: {
				type: 'advanced',
				name: 'Light brightness',
				description: 'Displays the current brightness of a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: (feedback) => {
					return { text: this.lightBrightness[feedback.options.selectedLight] + '%' }
				},
			},
			lightPowerConsumption: {
				type: 'advanced',
				name: 'Light power consumption',
				description: 'Displays the current power consumption of a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: (feedback) => {
					return { text: this.lightPower[feedback.options.selectedLight] + ' W' }
				},
			},
			inputState: {
				type: 'boolean',
				name: 'Input state',
				description: 'Feedback on the Shelly inputs',
				options: [
					{
						type: 'dropdown',
						label: 'Input',
						id: 'selectedInput',
						default: 0,
						choices: inputOptions,
					},
				],
				callback: (feedback) => {
					return this.inputStates[feedback.options.selectedInput]
				},
			},
		}
	}

	getActionDefinitions() {
		const lightOptions = Array.from({ length: this.lightCount }, (_, index) => ({
			id: index,
			label: `Light ${index + 1}`,
		}))

		const stateOptions = [
			{ id: 0, label: 'On' },
			{ id: 1, label: 'Off' },
		]

		return {
			setRgbState: {
				name: 'RGB: Set state',
				description: 'Turn the RGB channel on or off',
				options: [
					{
						type: 'dropdown',
						label: 'State',
						id: 'selectedState',
						default: 0,
						choices: stateOptions,
					},
				],
				callback: async (action) => {
					this.setRgbState(action.options.selectedState)
				},
			},
			toggleRgbState: {
				name: 'RGB: Toggle state',
				description: 'Toggle the RGB channel on/off',
				options: [],
				callback: async () => {
					if (this.rgbState === undefined) {
						this.rgbState = false
					}
					const targetState = this.rgbState == true ? 1 : 0
					this.setRgbState(targetState)
				},
			},
			setRgbColor: {
				name: 'RGB: Set color',
				description: 'Set the RGB color',
				options: [
					{
						type: 'colorpicker',
						label: 'Color',
						id: 'selectedColor',
						default: 0xff0000,
						enableAlpha: false,
					},
				],
				callback: async (action) => {
					const color = action.options.selectedColor
					const r = (color >> 16) & 0xff
					const g = (color >> 8) & 0xff
					const b = color & 0xff
					this.setRgbColor(r, g, b)
				},
			},
			setRgbBrightness: {
				name: 'RGB: Set brightness',
				description: 'Set the brightness of the RGB channel',
				options: [
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'selectedBrightness',
						default: 100,
						min: 0,
						max: 100,
					},
				],
				callback: async (action) => {
					this.setRgbBrightness(action.options.selectedBrightness)
				},
			},
			setLightState: {
				name: 'Light: Set state',
				description: 'Turn on/off a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
					{
						type: 'dropdown',
						label: 'State',
						id: 'selectedState',
						default: 0,
						choices: stateOptions,
					},
				],
				callback: async (action) => {
					this.setLightState(action.options.selectedLight, action.options.selectedState)
				},
			},
			toggleLight: {
				name: 'Light: Toggle state',
				description: 'Toggle a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: async (action) => {
					if (this.lightStates[action.options.selectedLight] === undefined) {
						this.lightStates[action.options.selectedLight] = false
					}
					const targetState = this.lightStates[action.options.selectedLight] == true ? 1 : 0
					this.setLightState(action.options.selectedLight, targetState)
				},
			},
			setLightBrightness: {
				name: 'Light: Set brightness',
				description: 'Set the brightness of a light channel',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'selectedBrightness',
						default: 100,
						min: 0,
						max: 100,
					},
				],
				callback: async (action) => {
					this.setLightBrightness(action.options.selectedLight, action.options.selectedBrightness)
				},
			},
		}
	}
}

class ShellyMasterDimmer {
	constructor(lightCount, inputCount, sendRequest) {
		this.lightCount = lightCount
		this.inputCount = inputCount
		this.sendRequest = sendRequest

		this.lightStates = []
		this.lightBrightness = []
		this.lightTempsCelsius = []
		this.lightTempsFahrenheit = []
		this.lightPower = []
		this.lightVoltage = []
		this.lightCurrent = []
		this.lightEnergy = []
		this.lightCalibrationProgress = []
		this.lightCalibrationRunning = []
		this.lightCalibrationErrors = []
		this.inputStates = []
	}

	parseIncomingData(data) {
		const parse = (source) => {
			if (!source) return

			for (let i = 0; i < this.lightCount; i++) {
				const lightData = source[`light:${i}`]
				if (!lightData) continue

				if (lightData.output !== undefined) {
					this.lightStates[i] = lightData.output
				}
				if (lightData.brightness !== undefined) {
					this.lightBrightness[i] = lightData.brightness
				}
				if (lightData.temperature !== undefined) {
					this.lightTempsCelsius[i] = lightData.temperature.tC
					this.lightTempsFahrenheit[i] = lightData.temperature.tF
				}
				if (lightData.apower !== undefined) {
					this.lightPower[i] = lightData.apower
				}
				if (lightData.voltage !== undefined) {
					this.lightVoltage[i] = lightData.voltage
				}
				if (lightData.current !== undefined) {
					this.lightCurrent[i] = lightData.current
				}
				if (lightData.aenergy?.total !== undefined) {
					this.lightEnergy[i] = lightData.aenergy.total
				}
				if (lightData.calibration !== undefined) {
					this.lightCalibrationRunning[i] = true
					this.lightCalibrationProgress[i] = lightData.calibration.progress ?? 0
					this.lightCalibrationErrors[i] = Array.isArray(lightData.calibration.errors)
						? lightData.calibration.errors.join(', ')
						: ''
				} else {
					this.lightCalibrationRunning[i] = false
					this.lightCalibrationProgress[i] = 0
					this.lightCalibrationErrors[i] = ''
				}
			}

			for (let i = 0; i < this.inputCount; i++) {
				const inputData = source[`input:${i}`]
				if (inputData?.state !== undefined) {
					this.inputStates[i] = inputData.state
				}
			}
		}

		if (data.result != null) {
			parse(data.result)
		}

		if (data.method === 'NotifyStatus') {
			parse(data.params)
		}
	}

	getVariableValues() {
		const values = {}

		for (let i = 0; i < this.lightCount; i++) {
			values[`light_${i + 1}_state`] = this.lightStates[i] ?? false
			values[`light_${i + 1}_brightness`] = this.lightBrightness[i] ?? 0
			values[`light_${i + 1}_temp_c`] = this.lightTempsCelsius[i] ?? ''
			values[`light_${i + 1}_temp_f`] = this.lightTempsFahrenheit[i] ?? ''
			values[`light_${i + 1}_power`] = this.lightPower[i] ?? ''
			values[`light_${i + 1}_voltage`] = this.lightVoltage[i] ?? ''
			values[`light_${i + 1}_current`] = this.lightCurrent[i] ?? ''
			values[`light_${i + 1}_energy`] = this.lightEnergy[i] ?? ''
			values[`light_${i + 1}_calibration_progress`] = this.lightCalibrationProgress[i] ?? 0
			values[`light_${i + 1}_calibration_status`] = this.lightCalibrationRunning[i] ? 'Running' : 'Idle'
			values[`light_${i + 1}_calibration_errors`] = this.lightCalibrationErrors[i] ?? ''
		}

		for (let i = 0; i < this.inputCount; i++) {
			values[`input_${i + 1}_state`] = this.inputStates[i] ?? false
		}

		return values
	}

	getVariableDefinitions() {
		const variables = []

		for (let i = 0; i < this.lightCount; i++) {
			variables.push(
				{ name: `Light ${i + 1} State`, variableId: `light_${i + 1}_state` },
				{ name: `Light ${i + 1} Brightness (%)`, variableId: `light_${i + 1}_brightness` },
				{ name: `Light ${i + 1} Temperature (°C)`, variableId: `light_${i + 1}_temp_c` },
				{ name: `Light ${i + 1} Temperature (°F)`, variableId: `light_${i + 1}_temp_f` },
				{ name: `Light ${i + 1} Power (W)`, variableId: `light_${i + 1}_power` },
				{ name: `Light ${i + 1} Voltage (V)`, variableId: `light_${i + 1}_voltage` },
				{ name: `Light ${i + 1} Current (A)`, variableId: `light_${i + 1}_current` },
				{ name: `Light ${i + 1} Energy (Wh)`, variableId: `light_${i + 1}_energy` },
				{ name: `Light ${i + 1} Calibration Progress (%)`, variableId: `light_${i + 1}_calibration_progress` },
				{ name: `Light ${i + 1} Calibration Status`, variableId: `light_${i + 1}_calibration_status` },
				{ name: `Light ${i + 1} Calibration Errors`, variableId: `light_${i + 1}_calibration_errors` },
			)
		}

		for (let i = 0; i < this.inputCount; i++) {
			variables.push({
				name: `Input ${i + 1} State`,
				variableId: `input_${i + 1}_state`,
			})
		}

		return variables
	}

	getFeedbackDefinitions() {
		const lightOptions = Array.from({ length: this.lightCount }, (_, index) => ({
			id: index,
			label: `Light ${index + 1}`,
		}))

		const inputOptions = Array.from({ length: this.inputCount }, (_, index) => ({
			id: index,
			label: `Input ${index + 1}`,
		}))

		return {
			lightState: {
				type: 'boolean',
				name: 'Light state',
				description: 'Feedback for light on/off state',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: (feedback) => {
					return this.lightStates[feedback.options.selectedLight] === true
				},
			},

			brightness: {
				type: 'boolean',
				name: 'Brightness',
				description: 'Compare current brightness with a value',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
					{
						type: 'dropdown',
						label: 'Comparison',
						id: 'operator',
						default: 'eq',
						choices: [
							{ id: 'eq', label: 'Equals' },
							{ id: 'gte', label: 'Greater than or equal' },
							{ id: 'lte', label: 'Less than or equal' },
							{ id: 'gt', label: 'Greater than' },
							{ id: 'lt', label: 'Less than' },
						],
					},
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'brightness',
						default: 50,
						min: 0,
						max: 100,
					},
				],
				callback: (feedback) => {
					const current = this.lightBrightness[feedback.options.selectedLight]
					const target = feedback.options.brightness

					if (current === undefined) return false

					switch (feedback.options.operator) {
						case 'eq':
							return current === target
						case 'gte':
							return current >= target
						case 'lte':
							return current <= target
						case 'gt':
							return current > target
						case 'lt':
							return current < target
						default:
							return false
					}
				},
			},

			inputState: {
				type: 'boolean',
				name: 'Input state',
				description: 'Feedback for Shelly input state',
				options: [
					{
						type: 'dropdown',
						label: 'Input',
						id: 'selectedInput',
						default: 0,
						choices: inputOptions,
					},
				],
				callback: (feedback) => {
					return this.inputStates[feedback.options.selectedInput] === true
				},
			},
			calibrationRunning: {
				type: 'boolean',
				name: 'Calibration running',
				description: 'Feedback is active while calibration is running',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: (feedback) => {
					return this.lightCalibrationRunning[feedback.options.selectedLight] === true
				},
			},
			powerConsumption: {
				type: 'advanced',
				name: 'Power consumption',
				description: 'Display current power consumption',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: (feedback) => ({
					text: `${this.lightPower[feedback.options.selectedLight] ?? 0} W`,
				}),
			},
		}
	}

	getActionDefinitions() {
		const lightOptions = Array.from({ length: this.lightCount }, (_, index) => ({
			id: index,
			label: `Light ${index + 1}`,
		}))

		return {
			setLightState: {
				name: 'Set light state',
				description: 'Turn a light on, off or toggle its current state',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
					{
						type: 'dropdown',
						label: 'State',
						id: 'state',
						default: 'on',
						choices: [
							{ id: 'on', label: 'On' },
							{ id: 'off', label: 'Off' },
							{ id: 'toggle', label: 'Toggle' },
						],
					},
				],
				callback: async (action) => {
					if (action.options.state === 'toggle') {
						this.sendRequest('Light.Toggle', {
							id: action.options.selectedLight,
						})
					} else {
						this.sendRequest('Light.Set', {
							id: action.options.selectedLight,
							on: action.options.state === 'on',
						})
					}
				},
			},

			setBrightness: {
				name: 'Set brightness',
				description: 'Set light brightness with an optional transition',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'brightness',
						default: 50,
						min: 0,
						max: 100,
					},
					{
						type: 'checkbox',
						label: 'Turn light on',
						id: 'turnOn',
						default: true,
					},
					{
						type: 'number',
						label: 'Transition duration (seconds, 0 = no transition)',
						id: 'transition',
						default: 0,
						min: 0,
						max: 10800,
						step: 0.1,
					},
				],
				callback: async (action) => {
					const params = {
						id: action.options.selectedLight,
						on: action.options.turnOn,
						brightness: action.options.brightness,
					}

					if (action.options.transition > 0) {
						params.transition_duration = action.options.transition
					}

					this.sendRequest('Light.Set', params)
				},
			},

			brightnessOffset: {
				name: 'Adjust brightness',
				description: 'Increase or decrease brightness relatively',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
					{
						type: 'number',
						label: 'Offset (%)',
						id: 'offset',
						default: 10,
						min: -100,
						max: 100,
					},
				],
				callback: async (action) => {
					this.sendRequest('Light.Set', {
						id: action.options.selectedLight,
						offset: action.options.offset,
					})
				},
			},

			dimControl: {
				name: 'Dim control',
				description: 'Start or stop continuous dimming',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
					{
						type: 'dropdown',
						label: 'Function',
						id: 'dimFunction',
						default: 'up',
						choices: [
							{ id: 'up', label: 'Dim Up' },
							{ id: 'down', label: 'Dim Down' },
							{ id: 'stop', label: 'Dim Stop' },
						],
					},
					{
						type: 'number',
						label: 'Fade rate (1 slow - 5 fast)',
						id: 'fadeRate',
						default: 3,
						min: 1,
						max: 5,
						isVisible: (options) => options.dimFunction !== 'stop',
					},
				],
				callback: async (action) => {
					if (action.options.dimFunction === 'stop') {
						this.sendRequest('Light.DimStop', {
							id: action.options.selectedLight,
						})
						return
					}

					this.sendRequest(action.options.dimFunction === 'up' ? 'Light.DimUp' : 'Light.DimDown', {
						id: action.options.selectedLight,
						fade_rate: action.options.fadeRate,
					})
				},
			},

			calibrate: {
				name: 'Start calibration',
				description: 'Start calibration for the selected light output',
				options: [
					{
						type: 'dropdown',
						label: 'Light',
						id: 'selectedLight',
						default: 0,
						choices: lightOptions,
					},
				],
				callback: async (action) => {
					this.sendRequest('Light.Calibrate', {
						id: action.options.selectedLight,
					})
				},
			},
		}
	}
}

class ShellyMasterRGBW {
	// Single colour component of the Shelly Plus RGBW PM in profile "rgbw" (rgbw:0, with white channel)
	// or profile "rgb" (rgb:0, without white channel).
	constructor(hasWhite, inputCount, sendRequest) {
		this.hasWhite = hasWhite
		this.inputCount = inputCount
		this.sendRequest = sendRequest
		this.component = hasWhite ? 'rgbw:0' : 'rgb:0'
		this.method = hasWhite ? 'RGBW' : 'RGB'
		this.label = hasWhite ? 'RGBW' : 'RGB'

		this.state = undefined
		this.color = [undefined, undefined, undefined]
		this.brightness = undefined
		this.white = undefined
		this.power = undefined
		this.voltage = undefined
		this.current = undefined
		this.energy = undefined
		this.tempCelsius = undefined
		this.tempFahrenheit = undefined

		this.inputStates = []
	}

	parseComponentData(componentData) {
		if (componentData == null) {
			return
		}
		if (componentData.output !== undefined) {
			this.state = componentData.output
		}
		if (componentData.rgb !== undefined) {
			this.color = componentData.rgb
		}
		if (componentData.brightness !== undefined) {
			this.brightness = componentData.brightness
		}
		if (componentData.white !== undefined) {
			this.white = componentData.white
		}
		if (componentData.apower !== undefined) {
			this.power = componentData.apower
		}
		if (componentData.voltage !== undefined) {
			this.voltage = componentData.voltage
		}
		if (componentData.current !== undefined) {
			this.current = componentData.current
		}
		if (componentData.aenergy?.total !== undefined) {
			this.energy = componentData.aenergy.total
		}
		if (componentData.temperature != null) {
			this.tempCelsius = componentData.temperature.tC
			this.tempFahrenheit = componentData.temperature.tF
		}
	}

	parseIncomingData(data) {
		let source = null
		if (data.result != null) {
			source = data.result
		} else if (data.method == 'NotifyStatus' && data.params != null) {
			source = data.params
		}
		if (source == null) {
			return
		}

		this.parseComponentData(source[this.component])
		for (let i = 0; i < this.inputCount; i++) {
			const inputKey = `input:${i}`
			if (source[inputKey]?.state !== undefined) {
				this.inputStates[i] = source[inputKey].state
			}
		}
	}

	set(params) {
		this.sendRequest(`${this.method}.Set`, { id: 0, ...params })
	}

	toggle() {
		this.sendRequest(`${this.method}.Toggle`, { id: 0 })
	}

	getVariableValues() {
		const variableValues = {}

		variableValues['rgb_state'] = this.state
		variableValues['rgb_red'] = this.color[0]
		variableValues['rgb_green'] = this.color[1]
		variableValues['rgb_blue'] = this.color[2]
		variableValues['rgb_brightness'] = this.brightness
		if (this.hasWhite) {
			variableValues['rgb_white'] = this.white
		}
		variableValues['rgb_consumption'] = this.power
		variableValues['rgb_voltage'] = this.voltage
		variableValues['rgb_current'] = this.current
		variableValues['rgb_energy'] = this.energy
		variableValues['rgb_temp_c'] = this.tempCelsius
		variableValues['rgb_temp_f'] = this.tempFahrenheit

		for (let i = 0; i < this.inputCount; i++) {
			variableValues[`input_${i + 1}_state`] = this.inputStates[i] != undefined ? this.inputStates[i] : false
		}

		return variableValues
	}

	getVariableDefinitions() {
		const l = this.label
		const variables = [
			{ name: `${l} State`, variableId: 'rgb_state' },
			{ name: `${l} Red`, variableId: 'rgb_red' },
			{ name: `${l} Green`, variableId: 'rgb_green' },
			{ name: `${l} Blue`, variableId: 'rgb_blue' },
			{ name: `${l} Brightness`, variableId: 'rgb_brightness' },
		]
		if (this.hasWhite) {
			variables.push({ name: `${l} White`, variableId: 'rgb_white' })
		}
		variables.push(
			{ name: `${l} Power Consumption (W)`, variableId: 'rgb_consumption' },
			{ name: `${l} Voltage (V)`, variableId: 'rgb_voltage' },
			{ name: `${l} Current (A)`, variableId: 'rgb_current' },
			{ name: `${l} Energy (Wh)`, variableId: 'rgb_energy' },
			{ name: `${l} Temperature (°C)`, variableId: 'rgb_temp_c' },
			{ name: `${l} Temperature (°F)`, variableId: 'rgb_temp_f' },
		)

		for (let i = 0; i < this.inputCount; i++) {
			variables.push({
				name: `Input ${i + 1} State`,
				variableId: `input_${i + 1}_state`,
			})
		}

		return variables
	}

	getFeedbackDefinitions() {
		const l = this.label
		const inputOptions = Array.from({ length: this.inputCount }, (_, index) => ({
			id: index,
			label: `Input ${index + 1}`,
		}))

		const feedbacks = {
			rgbState: {
				type: 'boolean',
				name: `${l} state`,
				description: `Get the on/off state of the ${l} output`,
				options: [],
				callback: () => {
					return this.state
				},
			},
			rgbColor: {
				type: 'advanced',
				name: `${l} color`,
				description: 'Displays the current RGB color as the button background color',
				options: [],
				callback: () => {
					const [r, g, b] = this.color
					return {
						bgcolor: ((r ?? 0) << 16) | ((g ?? 0) << 8) | (b ?? 0),
					}
				},
			},
			rgbBrightness: {
				type: 'advanced',
				name: `${l} brightness`,
				description: `Displays the current ${l} brightness`,
				options: [],
				callback: () => {
					return { text: this.brightness + '%' }
				},
			},
			rgbPowerConsumption: {
				type: 'advanced',
				name: `${l} power consumption`,
				description: `Displays the current power consumption of the ${l} output`,
				options: [],
				callback: () => {
					return { text: this.power + ' W' }
				},
			},
			inputState: {
				type: 'boolean',
				name: 'Input state',
				description: 'Feedback on the Shelly inputs',
				options: [
					{
						type: 'dropdown',
						label: 'Input',
						id: 'selectedInput',
						default: 0,
						choices: inputOptions,
					},
				],
				callback: (feedback) => {
					return this.inputStates[feedback.options.selectedInput]
				},
			},
		}

		if (this.hasWhite) {
			feedbacks.rgbWhite = {
				type: 'advanced',
				name: `${l} white level`,
				description: 'Displays the current white channel level (0-255)',
				options: [],
				callback: () => {
					return { text: String(this.white) }
				},
			}
		}

		return feedbacks
	}

	getActionDefinitions() {
		const l = this.label
		const stateOptions = [
			{ id: 0, label: 'On' },
			{ id: 1, label: 'Off' },
		]

		const actions = {
			setRgbState: {
				name: `${l}: Set state`,
				description: `Turn the ${l} output on or off`,
				options: [
					{
						type: 'dropdown',
						label: 'State',
						id: 'selectedState',
						default: 0,
						choices: stateOptions,
					},
				],
				callback: async (action) => {
					this.set({ on: action.options.selectedState == 0 })
				},
			},
			toggleRgbState: {
				name: `${l}: Toggle state`,
				description: `Toggle the ${l} output on/off`,
				options: [],
				callback: async () => {
					this.toggle()
				},
			},
			setRgbColor: {
				name: `${l}: Set color`,
				description: 'Set the RGB color',
				options: [
					{
						type: 'colorpicker',
						label: 'Color',
						id: 'selectedColor',
						default: 0xff0000,
						enableAlpha: false,
					},
				],
				callback: async (action) => {
					const color = action.options.selectedColor
					this.set({ rgb: [(color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff] })
				},
			},
			setRgbBrightness: {
				name: `${l}: Set brightness`,
				description: `Set the brightness of the ${l} output`,
				options: [
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'selectedBrightness',
						default: 100,
						min: 0,
						max: 100,
					},
				],
				callback: async (action) => {
					this.set({ brightness: action.options.selectedBrightness })
				},
			},
			adjustRgbBrightness: {
				name: `${l}: Adjust brightness`,
				description: 'Increase or decrease the brightness relative to the current value',
				options: [
					{
						type: 'number',
						label: 'Offset (%)',
						id: 'offset',
						default: 10,
						min: -100,
						max: 100,
					},
				],
				callback: async (action) => {
					this.set({ offset: action.options.offset })
				},
			},
		}

		if (this.hasWhite) {
			actions.setRgbwWhite = {
				name: `${l}: Set white level`,
				description: 'Set the level of the white channel',
				options: [
					{
						type: 'number',
						label: 'White (0-255)',
						id: 'selectedWhite',
						default: 255,
						min: 0,
						max: 255,
					},
				],
				callback: async (action) => {
					this.set({ white: action.options.selectedWhite })
				},
			}
			actions.setRgbwAll = {
				name: `${l}: Set color, white and brightness`,
				description: 'Set color, white level and brightness in a single command',
				options: [
					{
						type: 'colorpicker',
						label: 'Color',
						id: 'selectedColor',
						default: 0xff0000,
						enableAlpha: false,
					},
					{
						type: 'number',
						label: 'White (0-255)',
						id: 'selectedWhite',
						default: 0,
						min: 0,
						max: 255,
					},
					{
						type: 'number',
						label: 'Brightness (%)',
						id: 'selectedBrightness',
						default: 100,
						min: 0,
						max: 100,
					},
					{
						type: 'checkbox',
						label: 'Turn on',
						id: 'turnOn',
						default: true,
					},
				],
				callback: async (action) => {
					const color = action.options.selectedColor
					const params = {
						rgb: [(color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff],
						white: action.options.selectedWhite,
						brightness: action.options.selectedBrightness,
					}
					if (action.options.turnOn) {
						params.on = true
					}
					this.set(params)
				},
			}
		}

		return actions
	}
}

export {
	ShellyRelayMaster as ShellyMaster,
	ShellyRelayMasterPM as ShellyMasterPM,
	ShellyMasterCover,
	ShellyMasterInput,
	ShellyMasterRGBCCT,
	ShellyMasterLight,
	ShellyMasterCCT,
	ShellyMasterRGBLight,
	ShellyMasterDimmer,
	ShellyMasterRGBW,
}
