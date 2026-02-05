import db from '../server/config/database.js';

const staffMembers = [
    {
        name: 'Artur Śliwiński, MD, PhD',
        title: 'Specjalista Chirurgii Plastycznej, Rekonstrukcyjnej i Estetycznej | Specjalista Chirurgii Ogólnej',
        bio: 'Dr Artur Śliwiński jest certyfikowanym chirurgiem plastycznym i rekonstrukcyjnym z ponad 30-letnim doświadczeniem zawodowym w chirurgii estetycznej i rekonstrukcyjnej, medycynie estetycznej oraz chirurgii ogólnej. Jest znany z łączenia zaawansowanych technik chirurgicznych z silnym naciskiem na bezpieczeństwo pacjenta, naturalne wyniki i indywidualną opiekę.\n\nJest Założycielem i Dyrektorem Medycznym AMC Art Medical Center oraz konsultantem chirurgii plastycznej i rekonstrukcyjnej w Zachodniopomorskim Centrum Onkologicznym w Szczecinie, gdzie specjalizuje się w chirurgii rekonstrukcji piersi. W latach 2010-2012 pełnił funkcję Kierownika Oddziału Chirurgii Plastycznej i Rekonstrukcyjnej w 109 Szpitalu Wojskowym w Szczecinie.\n\nDr Śliwiński jest aktywnym członkiem wiodących krajowych i międzynarodowych towarzystw zawodowych, w tym ISAPS, IPRAS, EACS i Polskiego Towarzystwa Chirurgii Plastycznej, Rekonstrukcyjnej i Estetycznej, oraz regularnie uczestniczy w międzynarodowych konferencjach i zaawansowanych programach szkoleniowych.',
        image_url: '/team/artursliwinski.jpg',
        order_index: 0
    },
    { image_url: '/team/1_1283.jpg', order_index: 1 },
    { image_url: '/team/2_6751.jpg', order_index: 2 },
    { image_url: '/team/2G9A1827-2_wjhbebsize-2781.jpg', order_index: 3 },
    { image_url: '/team/2G9A1827_2_websize_4111.jpg', order_index: 4 },
    { image_url: '/team/3_357.jpg', order_index: 5 },
    { image_url: '/team/4_5279.jpg', order_index: 6 },
    { image_url: '/team/5_2540.jpg', order_index: 7 },
    { image_url: '/team/t2-3936.jpg', order_index: 8 },
    { image_url: '/team/t3-8831.jpg', order_index: 9 },
    { image_url: '/team/t4-7361.jpg', order_index: 10 }
];

const genericName = 'Specjalista AMC';
const genericTitle = 'Ekspert AMC';
const genericBio = 'Członek zespołu Art Medical Center dbający o najwyższy standard opieki nad pacjentem.';

console.log('Starting staff migration...');

const insertStaff = db.prepare(`
  INSERT INTO staff (name, title, bio, image_url, order_index, is_active)
  VALUES (?, ?, ?, ?, ?, 1)
`);

try {
    // Clear existing staff to avoid duplicates if rerun
    db.prepare('DELETE FROM staff').run();

    for (const member of staffMembers) {
        const name = member.name || `${genericName} ${member.order_index}`;
        const title = member.title || genericTitle;
        const bio = member.bio || genericBio;

        insertStaff.run(name, title, bio, member.image_url, member.order_index);
        console.log(`Migrated: ${name}`);
    }

    console.log('Staff migration completed successfully.');
} catch (error) {
    console.error('Migration failed:', error.message);
}
