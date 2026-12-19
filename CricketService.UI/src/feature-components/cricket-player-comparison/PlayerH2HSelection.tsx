import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useFetchAllPlayersInfo, PlayerInfo } from './hook/useFetchAllPlayersInfo';
import { Container, Row, Col, Alert, Spinner, FormGroup, Label, Input, Button, ListGroup, ListGroupItem } from 'reactstrap';
import { Modal } from '../../components/common/Modal';

import './PlayerH2HSelection.scss';

interface PlayerH2HSelectionProps {
  onPlayersSelected: (player1Uuid: string, player2Uuid: string) => void;
  isMenuOpened: boolean;
}

export const PlayerH2HSelection: React.FC<PlayerH2HSelectionProps> = ({
  onPlayersSelected,
  isMenuOpened
}) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedPlayer1, setSelectedPlayer1] = useState<string>('');
  const [selectedPlayer2, setSelectedPlayer2] = useState<string>('');
  const [searchPlayer1, setSearchPlayer1] = useState<string>('');
  const [searchPlayer2, setSearchPlayer2] = useState<string>('');
  const [showDropdown1, setShowDropdown1] = useState<boolean>(false);
  const [showDropdown2, setShowDropdown2] = useState<boolean>(false);

  const dropdown1Ref = useRef<HTMLDivElement>(null);
  const dropdown2Ref = useRef<HTMLDivElement>(null);
  
  const { data: allPlayers, isLoading, error } = useFetchAllPlayersInfo();

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdown1Ref.current && !dropdown1Ref.current.contains(event.target as Node)) {
        setShowDropdown1(false);
      }
      if (dropdown2Ref.current && !dropdown2Ref.current.contains(event.target as Node)) {
        setShowDropdown2(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sort players alphabetically once
  const sortedPlayers = useMemo(() => {
    return allPlayers?.sort((a, b) => a.fullName.localeCompare(b.fullName)) || [];
  }, [allPlayers]);

  // Filter players for dropdown 1 based on search
  const filteredPlayers1 = useMemo(() => {
    if (!searchPlayer1) return sortedPlayers;
    const search = searchPlayer1.toLowerCase();
    return sortedPlayers.filter(player => 
      player.fullName.toLowerCase().includes(search)
    );
  }, [sortedPlayers, searchPlayer1]);

  // Filter players for dropdown 2 (exclude selected player 1 and apply search)
  const filteredPlayers2 = useMemo(() => {
    const filtered = sortedPlayers.filter(player => player.uuid !== selectedPlayer1);
    if (!searchPlayer2) return filtered;
    const search = searchPlayer2.toLowerCase();
    return filtered.filter(player => 
      player.fullName.toLowerCase().includes(search)
    );
  }, [sortedPlayers, selectedPlayer1, searchPlayer2]);


  // Get selected player objects
  const selectedPlayer1Obj = useMemo(() => 
    sortedPlayers.find(p => p.uuid === selectedPlayer1),
    [sortedPlayers, selectedPlayer1]
  );

  const selectedPlayer2Obj = useMemo(() => 
    sortedPlayers.find(p => p.uuid === selectedPlayer2),
    [sortedPlayers, selectedPlayer2]
  );

  // Handle modal close
  const handleModalClose = useCallback(() => {
    setIsModalOpen(false);
    setSearchPlayer1('');
    setSearchPlayer2('');
    setShowDropdown1(false);
    setShowDropdown2(false);
  }, []);

  // Handle successful player selection
  const handleConfirmSelection = useCallback(() => {
    if (selectedPlayer1 && selectedPlayer2) {
      onPlayersSelected(selectedPlayer1, selectedPlayer2);
      setIsModalOpen(false);
      setSearchPlayer1('');
      setSearchPlayer2('');
      setShowDropdown1(false);
      setShowDropdown2(false);
    }
  }, [selectedPlayer1, selectedPlayer2, onPlayersSelected]);

  // Handle player 1 selection
  const handleSelectPlayer1 = useCallback((player: PlayerInfo) => {
    setSelectedPlayer1(player.uuid);
    setSearchPlayer1(player.fullName);
    setShowDropdown1(false);
    // Reset player 2 if it's the same as player 1
    if (selectedPlayer2 === player.uuid) {
      setSelectedPlayer2('');
      setSearchPlayer2('');
    }
  }, [selectedPlayer2]);

  // Handle player 2 selection
  const handleSelectPlayer2 = useCallback((player: PlayerInfo) => {
    setSelectedPlayer2(player.uuid);
    setSearchPlayer2(player.fullName);
    setShowDropdown2(false);
  }, []);

  // Handle search input changes
  const handleSearchPlayer1Change = useCallback((value: string) => {
    setSearchPlayer1(value);
    setShowDropdown1(true);
    if (!value) {
      setSelectedPlayer1('');
    }
  }, []);

  const handleSearchPlayer2Change = useCallback((value: string) => {
    setSearchPlayer2(value);
    setShowDropdown2(true);
    if (!value) {
      setSelectedPlayer2('');
    }
  }, []);


  if (!isMenuOpened) return null;

  return (
    <>
      {/* Compact trigger button */}
      <div className="player-selection-trigger">
        <Button 
          color="primary" 
          size="lg"
          onClick={() => setIsModalOpen(true)}
          className="mb-3"
        >
          🏏 Select Players for Comparison
        </Button>
      </div>

      {/* Modal for player selection */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        title="Select Players for Head-to-Head Comparison"
        width="600px"
        maxHeight="80vh"
        className="player-selection-modal"
        footer={
          <div className="d-flex justify-content-between align-items-center w-100">
            <Button color="secondary" onClick={handleModalClose}>
              Cancel
            </Button>
            <Button 
              color="primary" 
              onClick={handleConfirmSelection}
              disabled={!selectedPlayer1 || !selectedPlayer2}
            >
              Compare Players
            </Button>
          </div>
        }
      >
        {isLoading ? (
          <div className="text-center p-4">
            <Spinner color="primary" /> Loading players...
          </div>
        ) : error ? (
          <Alert color="danger">
            Error loading players: {error.message}
          </Alert>
        ) : (
          <Container fluid>
            <Row>
              <Col md={6}>
                <FormGroup>
                  <Label for="player1-search">Player 1:</Label>
                  <div className="searchable-dropdown" ref={dropdown1Ref}>
                    <Input
                      type="text"
                      id="player1-search"
                      placeholder="Search player..."
                      value={searchPlayer1}
                      onChange={(e) => handleSearchPlayer1Change(e.target.value)}
                      onFocus={() => setShowDropdown1(true)}
                      autoComplete="off"
                    />
                    {showDropdown1 && (
                      <div className="dropdown-list">
                        <ListGroup>
                          {filteredPlayers1.length > 0 ? (
                            filteredPlayers1.slice(0, 10).map((player: PlayerInfo) => (
                              <ListGroupItem
                                key={player.uuid}
                                action
                                onClick={() => handleSelectPlayer1(player)}
                                className={selectedPlayer1 === player.uuid ? 'active' : ''}
                              >
                                {player.fullName}
                              </ListGroupItem>
                            ))
                          ) : (
                            <ListGroupItem disabled>No players found</ListGroupItem>
                          )}
                        </ListGroup>
                      </div>
                    )}
                  </div>
                </FormGroup>
              </Col>

              <Col md={6}>
                <FormGroup>
                  <Label for="player2-search">Player 2:</Label>
                  <div className="searchable-dropdown" ref={dropdown2Ref}>
                    <Input
                      type="text"
                      id="player2-search"
                      placeholder="Search player..."
                      value={searchPlayer2}
                      onChange={(e) => handleSearchPlayer2Change(e.target.value)}
                      onFocus={() => setShowDropdown2(true)}
                      disabled={!selectedPlayer1}
                      autoComplete="off"
                    />
                    {showDropdown2 && selectedPlayer1 && (
                      <div className="dropdown-list">
                        <ListGroup>
                          {filteredPlayers2.length > 0 ? (
                            filteredPlayers2.slice(0, 10).map((player: PlayerInfo) => (
                              <ListGroupItem
                                key={player.uuid}
                                action
                                onClick={() => handleSelectPlayer2(player)}
                                className={selectedPlayer2 === player.uuid ? 'active' : ''}
                              >
                                {player.fullName}
                              </ListGroupItem>
                            ))
                          ) : (
                            <ListGroupItem disabled>No players found</ListGroupItem>
                          )}
                        </ListGroup>
                      </div>
                    )}
                  </div>
                </FormGroup>
              </Col>
            </Row>

            {selectedPlayer1Obj && selectedPlayer2Obj && (
              <Alert color="success" className="mt-3">
                <strong>Ready to Compare:</strong>{' '}
                <span className="text-primary font-weight-bold">
                  {selectedPlayer1Obj.fullName}
                </span>{' '}
                vs{' '}
                <span className="text-info font-weight-bold">
                  {selectedPlayer2Obj.fullName}
                </span>
              </Alert>
            )}
          </Container>
        )}
      </Modal>
    </>
  );
};