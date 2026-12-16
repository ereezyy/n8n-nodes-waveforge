import {
	NodeConnectionTypes,
	VersionedNodeType,
	type INodeProperties,
	type INodeType,
	type INodeTypeBaseDescription,
	type INodeTypeDescription,
} from 'n8n-workflow';
import { presetDescription } from './resources/preset';
import { renderDescriptionV1, renderDescriptionV2 } from './resources/render';

const baseDescription: INodeTypeBaseDescription = {
	displayName: 'WaveForge',
	name: 'waveForge',
	icon: { light: 'file:waveforge.svg', dark: 'file:waveforge.dark.svg' },
	group: ['transform'],
	description: 'Create music-video renders with the WaveForge API',
	defaultVersion: 2,
};

function versionedNode(version: 1 | 2, properties: INodeProperties[]): INodeType {
	const description: INodeTypeDescription = {
		...baseDescription,
		version,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		defaults: { name: 'WaveForge' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'waveForgeApi', required: true }],
		requestDefaults: {
			baseURL: 'https://waveforge.net',
			headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Render', value: 'render' },
					{ name: 'Preset', value: 'preset' },
				],
				default: 'render',
			},
			...properties,
			...presetDescription,
		],
	};
	return { description };
}

export class WaveForge extends VersionedNodeType {
	constructor() {
		super(
			{
				1: versionedNode(1, renderDescriptionV1),
				2: versionedNode(2, renderDescriptionV2),
			},
			baseDescription,
		);
	}
}
