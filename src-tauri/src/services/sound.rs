use std::f32::consts::PI;

/// Generates a pleasant 3-note chime WAV in memory and plays it asynchronously on Windows.
pub fn play_notification_chime() {
    std::thread::spawn(|| {
        let wav_bytes = build_chime_wav();
        play_wav_sync(&wav_bytes);
    });
}

fn build_chime_wav() -> Vec<u8> {
    let sample_rate: u32 = 44100;
    // Notes: C5 (523.25 Hz), E5 (659.25 Hz), G5 (783.99 Hz), C6 (1046.50 Hz)
    let notes: &[(f32, f32)] = &[
        (523.25, 0.14),
        (659.25, 0.14),
        (783.99, 0.14),
        (1046.50, 0.35),
    ];

    let mut samples: Vec<i16> = Vec::new();
    for &(freq, dur_sec) in notes {
        let count = (sample_rate as f32 * dur_sec) as usize;
        for i in 0..count {
            let t = i as f32 / sample_rate as f32;
            let progress = i as f32 / count as f32;
            // Smooth attack and exponential decay envelope
            let attack = (t / 0.015).min(1.0);
            let decay = (1.0 - progress).powf(1.4);
            let env = attack * decay;

            let fundamental = (2.0 * PI * freq * t).sin();
            let harmonic = 0.25 * (2.0 * PI * freq * 2.0 * t).sin();
            let val = (fundamental + harmonic) * env * 0.45;
            samples.push((val.clamp(-1.0, 1.0) * i16::MAX as f32) as i16);
        }
    }

    let data_len = (samples.len() * 2) as u32;
    let file_len = 36 + data_len;
    let mut wav = Vec::with_capacity(44 + data_len as usize);

    // RIFF header
    wav.extend_from_slice(b"RIFF");
    wav.extend_from_slice(&file_len.to_le_bytes());
    wav.extend_from_slice(b"WAVE");

    // fmt chunk
    wav.extend_from_slice(b"fmt ");
    wav.extend_from_slice(&16u32.to_le_bytes()); // PCM chunk size
    wav.extend_from_slice(&1u16.to_le_bytes()); // PCM format
    wav.extend_from_slice(&1u16.to_le_bytes()); // Mono
    wav.extend_from_slice(&sample_rate.to_le_bytes());
    wav.extend_from_slice(&(sample_rate * 2).to_le_bytes()); // Byte rate
    wav.extend_from_slice(&2u16.to_le_bytes()); // Block align
    wav.extend_from_slice(&16u16.to_le_bytes()); // Bits per sample

    // data chunk
    wav.extend_from_slice(b"data");
    wav.extend_from_slice(&data_len.to_le_bytes());
    for s in samples {
        wav.extend_from_slice(&s.to_le_bytes());
    }

    wav
}

#[cfg(target_os = "windows")]
fn play_wav_sync(wav_bytes: &[u8]) {
    const SND_SYNC: u32 = 0x0000;
    const SND_MEMORY: u32 = 0x0004;
    const SND_NODEFAULT: u32 = 0x0002;

    #[link(name = "winmm")]
    extern "system" {
        fn PlaySoundW(psz_sound: *const u8, hmod: *mut std::ffi::c_void, fdw_sound: u32) -> i32;
    }

    unsafe {
        PlaySoundW(
            wav_bytes.as_ptr(),
            std::ptr::null_mut(),
            SND_MEMORY | SND_SYNC | SND_NODEFAULT,
        );
    }
}

#[cfg(not(target_os = "windows"))]
fn play_wav_sync(_wav_bytes: &[u8]) {}
