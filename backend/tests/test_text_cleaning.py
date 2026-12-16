from src.text_cleaning import clean_text


def test_negations_are_kept():
    assert 'not' in clean_text('This is not good at all', 'eng').split()
    assert 'nahi' in clean_text('Ye acha nahi hai', 'urdu').split()


def test_question_mark_becomes_a_word():
    assert clean_text('Is this real?', 'eng').endswith('qmark')
    assert clean_text('Kya ye sahi hai???', 'urdu') == 'sahi qmark'


def test_emoji_hashtags_and_placeholders():
    out = clean_text("Don't like it \U0001F621 #fail [NAME]", 'eng')
    assert out == 'dont like emoji_enraged_face fail'


def test_slang_and_repeated_letters():
    out = clean_text('Ye acha nhi yaaaar gr8', 'urdu').split()
    assert 'achha' in out and 'great' in out and 'yaar' in out


def test_links_and_mentions_removed_and_empty_stays_empty():
    assert clean_text('@ali check https://youtu.be/abc now', 'eng') == 'check'
    assert clean_text('12345 !!!', 'eng') == ''
