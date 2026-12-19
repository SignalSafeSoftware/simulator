import type { Photo, PhotoMetadata } from '@signalsafe/simulator-core/apps/contracts';
import cave from './photos/cave.jpg?inline';
import hotel from './photos/hotel.jpg?inline';
import squirrel from './photos/squirrel.jpg?inline';
import cat from './photos/cat.jpg?inline';
import rooftop from './photos/rooftop.jpg?inline';

function samplePhoto(
    id: string,
    title: string,
    caption: string,
    data: string,
    metadata: PhotoMetadata,
    createdAt: string,
): Photo {
    return {
        id,
        title,
        caption,
        asset: { name: `${id}.jpg`, mime: 'image/jpeg', data },
        metadata: { ...metadata },
        original: { ...metadata },
        createdAt,
        updatedAt: createdAt,
    };
}

/** Sample photos with fictional capture records for offline editing and reset. */
export function createDemoPhotos(): Photo[] {
    return [
        samplePhoto(
            'demo-photo-cave',
            'Cave lights',
            'Colored lights illuminating a cave.',
            cave,
            {
                capturedAt: '2024-06-15T16:30:00',
                timeZone: 'America/New_York',
                latitude: 36,
                longitude: -86,
            },
            '2024-06-15T20:30:00.000Z',
        ),
        samplePhoto(
            'demo-photo-hotel',
            'Sea view',
            'A hotel balcony overlooking the sea.',
            hotel,
            {
                capturedAt: '2024-06-14T07:30:00',
                timeZone: 'Asia/Bangkok',
                latitude: 10,
                longitude: 100,
            },
            '2024-06-14T00:30:00.000Z',
        ),
        samplePhoto(
            'demo-photo-squirrel',
            'Relaxing squirrel',
            'A squirrel resting on a tree branch.',
            squirrel,
            {
                capturedAt: '2024-06-13T14:30:00',
                timeZone: 'America/Denver',
                latitude: 40,
                longitude: -105,
            },
            '2024-06-13T20:30:00.000Z',
        ),
        samplePhoto(
            'demo-photo-cat',
            'Friendly cat',
            'A cat sitting on a hotel reception desk.',
            cat,
            {
                capturedAt: '2024-06-12T10:30:00',
                timeZone: 'Asia/Bangkok',
                latitude: 15,
                longitude: 101,
            },
            '2024-06-12T03:30:00.000Z',
        ),
        samplePhoto(
            'demo-photo-rooftop',
            'Evening rooftops',
            'A person on a rooftop with city lights in the background.',
            rooftop,
            {
                capturedAt: '2024-06-11T19:30:00',
                timeZone: 'America/Bogota',
                latitude: 11,
                longitude: -75,
            },
            '2024-06-12T00:30:00.000Z',
        ),
    ];
}
