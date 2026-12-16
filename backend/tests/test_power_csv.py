import pytest
from backend.app.environment import from_csv


def parse(text):
    return from_csv(text.encode(), 'estimated', 'NASA', 31, -8)


@pytest.mark.parametrize('columns,row', [('YEAR,DOY', '2024,60'), ('YEAR,MO,DY', '2024,2,29')])
@pytest.mark.parametrize('rain', ['PRECTOT', 'PRECTOTCORR'])
def test_native(columns, row, rain):
    result = parse(f'-BEGIN HEADER-\nNASA POWER\n-END HEADER-\n{columns},{rain},T2M\n{row},-999,20')
    assert result['records'] == [{'date': '2024-02-29', 'precipitation_mm': None, 'temperature_c': 20}]
    assert result['provenance']['quality_report']['missing_precipitation'] == 1
    assert 'NASA POWER' in result['provenance']['source_metadata']


@pytest.mark.parametrize('rows', ['2023,366,1,20', '2024,0,1,20', '2024,1,1,20\n2024,1,2,21', '2024,1,-2,20'])
def test_invalid(rows):
    with pytest.raises(ValueError):
        parse('YEAR,DOY,PRECTOT,T2M\n' + rows)
