import {
	NodeOperationError,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IHttpRequestOptions,
	type INodeProperties,
} from 'n8n-workflow';

const show = (operation: string[], extra?: Record<string, string[]>) => ({
	show: { resource: ['render'], operation, ...extra },
});

const omitBlank = '={{$value || undefined}}';

const operations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['render'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create a render',
			description:
				'Start a music-video render. Needs an audio source and an image source. Live keys use videos from your WaveForge plan.',
			routing: { request: { method: 'POST', url: '/api/v1/renders' } },
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get render status',
			description: 'Get the status and progress of a render',
			routing: {
				request: {
					method: 'GET',
					url: '=/api/v1/renders/{{encodeURIComponent($parameter.renderId)}}',
				},
			},
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many renders',
			description: 'List recent renders for this key mode',
			routing: {
				request: { method: 'GET', url: '/api/v1/renders' },
				output: { postReceive: [{ type: 'rootProperty', properties: { property: 'renders' } }] },
			},
		},
		{
			name: 'Get Output',
			value: 'getOutput',
			action: 'Get render output URL',
			description: 'Get the video URL of a completed render (error 409 if not ready)',
			routing: {
				request: {
					method: 'GET',
					url: '=/api/v1/renders/{{encodeURIComponent($parameter.renderId)}}/output',
				},
			},
		},
	],
	default: 'create',
};

const createNotice: INodeProperties = {
	displayName:
		'Create needs an audio source and an image source. Each one is a public URL or a stored upload key. Blank values are not sent.',
	name: 'createNotice',
	type: 'notice',
	default: '',
	displayOptions: show(['create']),
};

const renderId: INodeProperties = {
	displayName: 'Render ID',
	name: 'renderId',
	type: 'string',
	required: true,
	default: '',
	displayOptions: show(['get', 'getOutput']),
	description: 'ID returned by the Create operation',
};

const limit: INodeProperties = {
	displayName: 'Limit',
	name: 'limit',
	type: 'number',
	typeOptions: { minValue: 1, maxValue: 50 },
	default: 50,
	displayOptions: show(['getAll']),
	description: 'Max number of results to return',
	routing: { send: { type: 'query', property: 'limit' } },
};

const filled = (value: unknown) => typeof value === 'string' && value.trim().length > 0;

export function missingCreateSources(parameters: IDataObject): string | undefined {
	const additional = parameters.additionalFields;
	const extra = additional && typeof additional === 'object' ? (additional as IDataObject) : {};
	const audio =
		filled(parameters.audioUrl) ||
		filled(parameters.audioKey) ||
		filled(extra.audioUrl) ||
		filled(extra.audioKey);
	const image =
		filled(parameters.imageUrl) ||
		filled(parameters.imageKey) ||
		filled(extra.imageUrl) ||
		filled(extra.imageKey);
	if (!audio && !image) {
		return 'Create needs an audio URL or audio key, and an image URL or image key.';
	}
	if (!audio) return 'Create needs an audio URL or audio key.';
	if (!image) return 'Create needs an image URL or image key.';
	return undefined;
}

async function requireCreateSources(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const message = missingCreateSources(this.getNode().parameters);
	if (message) throw new NodeOperationError(this.getNode(), message);
	return requestOptions;
}

const title: INodeProperties = {
	displayName: 'Title',
	name: 'title',
	type: 'string',
	required: true,
	default: '',
	displayOptions: show(['create']),
	description: 'Track title shown in the video',
	routing: {
		send: { type: 'body', property: 'title', preSend: [requireCreateSources] },
	},
};

const textBody = (property: string) => ({
	send: { type: 'body' as const, property, value: omitBlank },
});

const artist: INodeProperties = {
	displayName: 'Artist',
	name: 'artist',
	type: 'string',
	default: '',
	routing: textBody('artist'),
};

const audioKey: INodeProperties = {
	displayName: 'Audio Key',
	name: 'audioKey',
	type: 'string',
	default: '',
	description: 'Stored file key from a WaveForge upload (instead of Audio URL)',
	routing: textBody('audioKey'),
};

const format: INodeProperties = {
	displayName: 'Format',
	name: 'format',
	type: 'options',
	default: 'landscape',
	options: [
		{ name: 'Canvas (Spotify, 540x960)', value: 'canvas' },
		{ name: 'Landscape', value: 'landscape' },
		{ name: 'Square', value: 'square' },
		{ name: 'Vertical', value: 'vertical' },
	],
	routing: { send: { type: 'body', property: 'format' } },
};

const imageKey: INodeProperties = {
	displayName: 'Image Key',
	name: 'imageKey',
	type: 'string',
	default: '',
	description: 'Stored file key from a WaveForge upload (instead of Image URL)',
	routing: textBody('imageKey'),
};

const imageUrl: INodeProperties = {
	displayName: 'Image URL',
	name: 'imageUrl',
	type: 'string',
	default: '',
	description: 'Public URL of the cover image',
	routing: textBody('imageUrl'),
};

const includeOutro: INodeProperties = {
	displayName: 'Include Outro',
	name: 'includeOutro',
	type: 'boolean',
	default: false,
	routing: { send: { type: 'body', property: 'includeOutro' } },
};

const preset: INodeProperties = {
	displayName: 'Preset',
	name: 'preset',
	type: 'string',
	default: '',
	description: 'Visualizer ID from Preset → Get Many',
	routing: textBody('preset'),
};

const resolution: INodeProperties = {
	displayName: 'Resolution',
	name: 'resolution',
	type: 'string',
	default: '',
	placeholder: '1280x720',
	description: "WxH; must be one of the chosen format's sizes. Leave blank for the format default.",
	routing: textBody('resolution'),
};

const additional = (options: INodeProperties[]): INodeProperties => ({
	displayName: 'Additional Fields',
	name: 'additionalFields',
	type: 'collection',
	placeholder: 'Add Field',
	default: {},
	displayOptions: show(['create']),
	options,
});

const source = (name: string, displayName: string): INodeProperties => ({
	displayName,
	name,
	type: 'options',
	noDataExpression: true,
	default: 'url',
	displayOptions: show(['create']),
	options: [
		{ name: 'Public URL', value: 'url' },
		{ name: 'Upload Key', value: 'key' },
	],
});

export const renderDescriptionV1: INodeProperties[] = [
	operations,
	createNotice,
	renderId,
	limit,
	title,
	{
		displayName: 'Audio URL',
		name: 'audioUrl',
		type: 'string',
		default: '',
		displayOptions: show(['create']),
		description: 'Public URL of the audio file. Required unless Audio Key is set.',
		routing: textBody('audioUrl'),
	},
	additional([artist, audioKey, format, imageKey, imageUrl, includeOutro, preset, resolution]),
];

export const renderDescriptionV2: INodeProperties[] = [
	operations,
	createNotice,
	renderId,
	limit,
	title,
	source('audioSource', 'Audio Source'),
	{
		displayName: 'Audio URL',
		name: 'audioUrl',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(['create'], { audioSource: ['url'] }),
		description: 'Public URL of the audio file to render',
		routing: textBody('audioUrl'),
	},
	{
		...audioKey,
		required: true,
		displayOptions: show(['create'], { audioSource: ['key'] }),
		description: 'Stored audio file key from a WaveForge upload',
	},
	source('imageSource', 'Image Source'),
	{
		...imageUrl,
		required: true,
		displayOptions: show(['create'], { imageSource: ['url'] }),
	},
	{
		...imageKey,
		required: true,
		displayOptions: show(['create'], { imageSource: ['key'] }),
		description: 'Stored image file key from a WaveForge upload',
	},
	additional([artist, format, includeOutro, preset, resolution]),
];
