import { Regex } from '@companion-module/base'

export const configFields = [
	{
		type: 'textinput',
		id: 'targetIp',
		label: 'Target IP',
		width: 6,
		regex: Regex.HOSTNAME,
	},
	{
		type: 'checkbox',
		id: 'reconnect',
		label: 'Reconnect',
		tooltip: 'Reconnect on WebSocket error (after 5 secs)',
		width: 6,
		default: true,
	},
	{
		type: 'textinput',
		id: 'password',
		label: 'Password (optional)',
		width: 12,
	},
	{
		type: 'static-text',
		id: 'info',
		width: 12,
		value:
			'Please select the correct Shelly product from the dropdown menu, ' +
			'before setting up any buttons - this is because the different products ' +
			'have different actions and feedbacks. <br> <i>Changing the product after ' +
			'buttons have been setup can break things!</i>',
	},
	{
		type: 'dropdown',
		id: 'shellyProduct',
		label: 'Shelly Product',
		width: 6,
		default: 0,
		choices: [
			{ id: 0, label: 'Shelly Plus 1' },
			{ id: 1, label: 'Shelly Plus 1PM' },
			{ id: 2, label: 'Shelly Plus 2PM Relay Mode' },
			{ id: 3, label: 'Shelly Plus 2PM Roller Mode' },
			{ id: 4, label: 'Shelly Pro 1' },
			{ id: 5, label: 'Shelly Pro 1PM' },
			{ id: 6, label: 'Shelly Pro 2' },
			{ id: 7, label: 'Shelly Pro 2PM Relay Mode' },
			{ id: 8, label: 'Shelly Pro 2PM Roller Mode' },
			{ id: 9, label: 'Shelly Pro 3' },
			{ id: 10, label: 'Shelly Pro 4PM' },
			{ id: 11, label: 'Shelly Pro Dual Cover PM' },
			{ id: 12, label: 'Shelly Plus I4' },
			{ id: 13, label: 'Shelly Pro RGBWW PM' },
			{ id: 14, label: 'Shelly Dimmer Gen4' },
			{ id: 15, label: 'Shelly Pro Dimmer 2PM' },
			{ id: 16, label: 'Shelly Plus RGBW PM' },
		],
	},
	{
		type: 'dropdown',
		id: 'rgbwwMode',
		label: 'RGBWW Mode',
		width: 6,
		default: 0,
		isVisible: (options) => options.shellyProduct == 13,
		choices: [
			{ id: 0, label: 'RGB + CCT (rgbcct, default profile)' },
			{ id: 1, label: '5x Light (light, generic dimmer channels)' },
			{ id: 2, label: '2x CCT (cctx2)' },
			{ id: 3, label: 'RGB + 2x Light (rgbx2light)' },
		],
	},
	{
		type: 'dropdown',
		id: 'rgbwPmMode',
		label: 'RGBW PM Profile',
		width: 6,
		default: 0,
		isVisible: (options) => options.shellyProduct == 16,
		choices: [
			{ id: 0, label: 'RGBW (rgbw)' },
			{ id: 1, label: 'RGB (rgb)' },
			{ id: 2, label: '4x Light (light, generic dimmer channels)' },
		],
	},
]
